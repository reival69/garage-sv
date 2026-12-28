// Garage — Biblioteca técnica on the server: PDF storage, viewing and search.
//
// The document metadata (title, vehicle tags…) is a normal `library` document
// synced through syncDocs. The heavy parts live in storage, next to the photos:
//   {tenant}/library/{docId}.pdf         the original PDF
//   {tenant}/library/{docId}.pages.json  extracted text per page
// The text is extracted in the browser (pdf.js) and uploaded with the file.
//
// Unlike photos (/files/…, where knowing the URL is enough), manuals are often
// copyrighted: every request needs a signed-in user of that same workshop.
//
// Routes (dispatched from src/server.ts):
//   POST /api/library/upload-url    JSON: { id, size } → where to send both files
//   PUT  /api/library/local/{file}  receives them when storing on disk
//   POST /api/library/confirm       JSON: { id } → checks what was uploaded
//   GET  /api/library/file/{id}     the PDF, inline
//   POST /api/library/search        JSON: { query, ids, limit }
//   POST /api/library/delete        JSON: { id }
import type { User } from "@/types";
import { searchPages, type DocPages } from "@/lib/library-search";
import {
  getFile,
  peekFile,
  putFile,
  removeFiles,
  signDownload,
  signUpload,
  usesSupabaseStorage,
} from "./storage.server";

export const MAX_PDF_BYTES = 50 * 1024 * 1024;
const MAX_TEXT_CHARS = 30 * 1024 * 1024;
const MAX_PAGES = 5000;
const ID = /^[A-Za-z0-9_-]{1,80}$/;

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

function libraryDir(tenantId: string) {
  const safeTenant = tenantId.replace(/[^a-zA-Z0-9_-]/g, "_");
  if (!safeTenant || safeTenant === "." || safeTenant === "..")
    throw new HttpError(403, "Åtkomst nekad.");
  return `${safeTenant}/library`;
}

function checkId(id: unknown): string {
  if (typeof id !== "string" || !ID.test(id)) throw new HttpError(400, "Ogiltigt dokument.");
  return id;
}

/** Signed-in workshop user allowed to use the Biblioteca. */
async function requireUser(request: Request): Promise<User & { tenantId: string }> {
  const { sessionFromRequest } = await import("./auth.server");
  const { blockedTenant } = await import("./access.server");
  const { can } = await import("@/lib/permissions");
  const session = await sessionFromRequest(request);
  if (!session) throw new HttpError(401, "Logga in för att använda biblioteket.");
  const { user } = session;
  if (!user.tenantId || !can(user.role, "biblioteca")) throw new HttpError(403, "Åtkomst nekad.");
  if (await blockedTenant(user, !!session.impersonatorId)) {
    throw new HttpError(402, "Verkstadens abonnemang är inte aktivt.");
  }
  return user as User & { tenantId: string };
}

// Page text is read often while searching: keep the most recent ones in memory.
const pagesCache = new Map<string, string[]>();
const CACHE_ENTRIES = 40;

async function loadPages(tenantId: string, id: string): Promise<string[]> {
  const key = `${tenantId}:${id}`;
  const hit = pagesCache.get(key);
  if (hit) {
    pagesCache.delete(key);
    pagesCache.set(key, hit);
    return hit;
  }
  let pages: string[] = [];
  try {
    const raw = await getFile(`${libraryDir(tenantId)}/${id}.pages.json`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw.toString("utf8"));
    if (Array.isArray(parsed)) pages = parsed.map((p) => (typeof p === "string" ? p : ""));
  } catch {
    return [];
  }
  pagesCache.set(key, pages);
  if (pagesCache.size > CACHE_ENTRIES) pagesCache.delete(pagesCache.keys().next().value!);
  return pages;
}

const pdfFile = (user: { tenantId: string }, id: string) =>
  `${libraryDir(user.tenantId)}/${id}.pdf`;
const pagesFile = (user: { tenantId: string }, id: string) =>
  `${libraryDir(user.tenantId)}/${id}.pages.json`;

/** Where the browser must send the PDF and its text. */
async function uploadUrls(request: Request, user: User & { tenantId: string }) {
  const body = (await request.json().catch(() => null)) as { id?: unknown; size?: unknown } | null;
  const id = checkId(body?.id);
  if (!(Number(body?.size) > 0)) throw new HttpError(400, "PDF-filen saknas.");
  if (Number(body?.size) > MAX_PDF_BYTES) {
    throw new HttpError(413, "PDF-filen är för stor (max 50 MB).");
  }
  // Never overwrite: ids are random, a clash means someone is replaying a request
  if (await peekFile(pdfFile(user, id), 1)) throw new HttpError(409, "Dokumentet finns redan.");
  const [pdf, pages] = await Promise.all([
    signUpload(pdfFile(user, id)),
    signUpload(pagesFile(user, id)),
  ]);
  return json({
    pdf: pdf ?? `/api/library/local/${id}.pdf`,
    pages: pages ?? `/api/library/local/${id}.pages.json`,
  });
}

/** Receives one of the files when they are stored on disk (never on Vercel). */
async function receiveLocal(
  request: Request,
  user: User & { tenantId: string },
  id: string,
  ext: string,
) {
  const file = ext === "pdf" ? pdfFile(user, id) : pagesFile(user, id);
  const max = ext === "pdf" ? MAX_PDF_BYTES : MAX_TEXT_CHARS * 2;
  if (Number(request.headers.get("content-length") ?? 0) > max) {
    throw new HttpError(413, "PDF-filen är för stor (max 50 MB).");
  }
  if (await peekFile(file, 1)) throw new HttpError(409, "Dokumentet finns redan.");
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > max) throw new HttpError(413, "PDF-filen är för stor (max 50 MB).");
  await putFile(file, bytes, ext === "pdf" ? "application/pdf" : "application/json");
  return json({ ok: true });
}

/** Checks the uploaded files; whatever is not a real PDF with its text is deleted. */
async function confirmUpload(request: Request, user: User & { tenantId: string }) {
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const id = checkId(body?.id);
  try {
    const pdf = await peekFile(pdfFile(user, id), 5);
    if (!pdf) throw new HttpError(400, "PDF-filen saknas.");
    if (pdf.size > MAX_PDF_BYTES) throw new HttpError(413, "PDF-filen är för stor (max 50 MB).");
    if (pdf.start.toString("latin1") !== "%PDF-") {
      throw new HttpError(400, "Filen är inte en PDF.");
    }
    let pages: string[];
    try {
      const raw = await getFile(pagesFile(user, id));
      const parsed: unknown = JSON.parse(raw?.toString("utf8") ?? "");
      if (!Array.isArray(parsed) || parsed.length > MAX_PAGES) throw new Error();
      pages = parsed.map((p) => (typeof p === "string" ? p : ""));
    } catch {
      throw new HttpError(400, "PDF-filens text är ogiltig.");
    }
    if (pages.reduce((n, p) => n + p.length, 0) > MAX_TEXT_CHARS) {
      throw new HttpError(413, "PDF-filen innehåller för mycket text.");
    }
    pagesCache.set(`${user.tenantId}:${id}`, pages);
    return json({ ok: true, pageCount: pages.length });
  } catch (err) {
    if (err instanceof HttpError) await removeFiles([pdfFile(user, id), pagesFile(user, id)]);
    throw err;
  }
}

async function serveFile(user: User & { tenantId: string }, id: string) {
  const file = pdfFile(user, id);
  if (usesSupabaseStorage()) {
    if (!(await peekFile(file, 1))) {
      return new Response("Dokumentet hittades inte", { status: 404 });
    }
    // The browser keeps the #page of the original address after the redirect
    return new Response(null, {
      status: 302,
      headers: { location: (await signDownload(file, 300))!, "cache-control": "no-store" },
    });
  }
  const body = await getFile(file);
  if (!body) return new Response("Dokumentet hittades inte", { status: 404 });
  return new Response(new Uint8Array(body), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${id}.pdf"`,
      // Not cached: a deleted manual (or a signed-out user) must not reopen it from cache
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

async function search(request: Request, user: User & { tenantId: string }) {
  const body = (await request.json().catch(() => null)) as {
    query?: unknown;
    ids?: unknown;
    limit?: unknown;
  } | null;
  const query = typeof body?.query === "string" ? body.query.slice(0, 300) : "";
  const ids = Array.isArray(body?.ids) ? body.ids.slice(0, 500).map(checkId) : [];
  const limit = Math.min(Math.max(Number(body?.limit) || 10, 1), 30);
  const docs: DocPages[] = [];
  for (let i = 0; i < ids.length; i += 8) {
    const group = ids.slice(i, i + 8);
    const texts = await Promise.all(group.map((id) => loadPages(user.tenantId, id)));
    group.forEach((docId, n) => docs.push({ docId, pages: texts[n] }));
  }
  return json({ hits: searchPages(docs, query, limit) });
}

async function remove(request: Request, user: User & { tenantId: string }) {
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const id = checkId(body?.id);
  await removeFiles([pdfFile(user, id), pagesFile(user, id)]);
  pagesCache.delete(`${user.tenantId}:${id}`);
  return json({ ok: true });
}

/** Handles /api/library/*; returns null for any other path. */
export async function handleLibraryRequest(request: Request, pathname: string) {
  if (!pathname.startsWith("/api/library/")) return null;
  try {
    const user = await requireUser(request);
    const fileMatch = /^\/api\/library\/file\/([A-Za-z0-9_-]{1,80})$/.exec(pathname);
    if (fileMatch && (request.method === "GET" || request.method === "HEAD")) {
      return await serveFile(user, fileMatch[1]);
    }
    const local = /^\/api\/library\/local\/([A-Za-z0-9_-]{1,80})\.(pdf|pages\.json)$/.exec(
      pathname,
    );
    if (local && request.method === "PUT" && !usesSupabaseStorage()) {
      return await receiveLocal(request, user, local[1], local[2]);
    }
    if (request.method === "POST") {
      if (pathname === "/api/library/upload-url") return await uploadUrls(request, user);
      if (pathname === "/api/library/confirm") return await confirmUpload(request, user);
      if (pathname === "/api/library/search") return await search(request, user);
      if (pathname === "/api/library/delete") return await remove(request, user);
    }
    return json({ error: "Hittades inte" }, 404);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error("Bibliotek:", err);
    return json({ error: "Serverfel." }, 500);
  }
}
