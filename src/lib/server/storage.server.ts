// Garage — where uploaded files live (server only).
//
// On Vercel nothing written to disk survives, so photos, signatures and PDFs go
// to a private Supabase Storage bucket. Without Supabase (local development or
// an own server) they are written to UPLOAD_DIR. Paths are the same in both:
//   {tenant}/{random}.jpg
//   {tenant}/library/{docId}.pdf  and  {tenant}/library/{docId}.pages.json
import { mkdir, open, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const BUCKET = "garage";

function supabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { base: `${url.replace(/\/+$/, "")}/storage/v1`, key } : null;
}

export const usesSupabaseStorage = () => supabase() !== null;

const uploadDir = () => process.env.UPLOAD_DIR ?? path.resolve(".data/uploads");

/** Absolute path on disk; refuses anything that would leave the upload folder. */
function diskPath(file: string) {
  if (process.env.VERCEL) {
    throw new Error("Supabase Storage is not configured (SUPABASE_URL, SUPABASE_SECRET_KEY)");
  }
  const root = uploadDir();
  const full = path.resolve(root, file);
  if (!full.startsWith(path.resolve(root) + path.sep)) throw new Error("Invalid file path");
  return full;
}

async function call(
  s: { base: string; key: string },
  method: string,
  route: string,
  init: { body?: BodyInit; headers?: Record<string, string> } = {},
) {
  return fetch(`${s.base}/${route}`, {
    method,
    body: init.body,
    headers: { apikey: s.key, authorization: `Bearer ${s.key}`, ...init.headers },
  });
}

async function failed(what: string, res: Response): Promise<never> {
  throw new Error(`Supabase Storage: ${what} (${res.status}) ${(await res.text()).slice(0, 200)}`);
}

const json = (body: unknown) => ({
  body: JSON.stringify(body),
  headers: { "content-type": "application/json" },
});

export async function putFile(file: string, bytes: Uint8Array, type: string): Promise<void> {
  const s = supabase();
  if (!s) {
    const full = diskPath(file);
    await mkdir(path.dirname(full), { recursive: true });
    await writeFile(full, bytes);
    return;
  }
  const res = await call(s, "POST", `object/${BUCKET}/${file}`, {
    body: bytes as unknown as BodyInit,
    headers: { "content-type": type },
  });
  if (!res.ok) await failed("upload", res);
}

/** Storage answers 400 or 404 for a missing object, depending on its version. */
async function isMissing(res: Response) {
  if (res.status === 404) return true;
  return res.status === 400 && /not.?found/i.test(await res.clone().text());
}

/** The file, or null when it does not exist. */
export async function getFile(file: string): Promise<Buffer | null> {
  const s = supabase();
  if (!s) {
    const full = diskPath(file);
    return readFile(full).catch(() => null);
  }
  const res = await call(s, "GET", `object/authenticated/${BUCKET}/${file}`);
  if (res.ok) return Buffer.from(await res.arrayBuffer());
  if (await isMissing(res)) return null;
  return failed("download", res);
}

/** Size and first bytes, without downloading the whole file. */
export async function peekFile(
  file: string,
  length: number,
): Promise<{ size: number; start: Buffer } | null> {
  const s = supabase();
  if (!s) {
    const full = diskPath(file);
    const info = await stat(full).catch(() => null);
    if (!info) return null;
    const handle = await open(full);
    try {
      const start = Buffer.alloc(Math.min(length, info.size));
      await handle.read(start, 0, start.length, 0);
      return { size: info.size, start };
    } finally {
      await handle.close();
    }
  }
  const res = await call(s, "GET", `object/authenticated/${BUCKET}/${file}`, {
    headers: { range: `bytes=0-${length - 1}` },
  });
  if (!res.ok) return (await isMissing(res)) ? null : failed("read", res);
  const size = Number(
    res.headers.get("content-range")?.split("/")[1] ?? res.headers.get("content-length"),
  );
  return { size, start: Buffer.from(await res.arrayBuffer()).subarray(0, length) };
}

export async function removeFiles(files: string[]): Promise<void> {
  if (!files.length) return;
  const s = supabase();
  if (!s) {
    await Promise.all(files.map((f) => rm(diskPath(f), { force: true })));
    return;
  }
  const res = await call(s, "DELETE", `object/${BUCKET}`, json({ prefixes: files }));
  if (!res.ok) await failed("delete", res);
}

/** Deletes everything a workshop has uploaded. */
export async function removeTenantFolder(tenant: string): Promise<void> {
  const s = supabase();
  if (!s) {
    await rm(diskPath(tenant), { recursive: true, force: true });
    return;
  }
  for (const folder of [tenant, `${tenant}/library`]) {
    for (;;) {
      const res = await call(
        s,
        "POST",
        `object/list/${BUCKET}`,
        json({ prefix: folder, limit: 100, offset: 0 }),
      );
      if (!res.ok) await failed("list", res);
      // Folders are listed too, without an id
      const items = ((await res.json()) as { name: string; id: string | null }[]).filter(
        (i) => i.id,
      );
      if (!items.length) break;
      await removeFiles(items.map((i) => `${folder}/${i.name}`));
    }
  }
}

/**
 * Address the browser can send a file to directly. Vercel refuses requests over
 * 4.5 MB, so PDFs can't go through our server. Null when storing on disk.
 */
export async function signUpload(file: string): Promise<string | null> {
  const s = supabase();
  if (!s) return null;
  const res = await call(s, "POST", `object/upload/sign/${BUCKET}/${file}`, json({}));
  if (!res.ok) await failed("sign upload", res);
  return s.base + ((await res.json()) as { url: string }).url;
}

/** Address that opens a file for a short time. Null when storing on disk. */
export async function signDownload(file: string, seconds: number): Promise<string | null> {
  const s = supabase();
  if (!s) return null;
  const res = await call(s, "POST", `object/sign/${BUCKET}/${file}`, json({ expiresIn: seconds }));
  if (!res.ok) await failed("sign download", res);
  return s.base + ((await res.json()) as { signedURL: string }).signedURL;
}
