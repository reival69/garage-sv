// Garage — demo requests from the public contact page (server only).
import type { DemoRequest } from "@/types";
import { rateLimit } from "./auth.server";
import { db, GLOBAL_TENANT } from "./db.server";

export interface DemoRequestInput {
  name: string;
  email: string;
  workshop?: string;
  message: string;
  /** Hidden field: people leave it empty, spam bots fill it in. */
  extra?: string;
}

export type DemoRequestResult = { ok: true; error: null } | { ok: false; error: string };

export async function saveDemoRequest(
  data: DemoRequestInput,
  ip: string,
): Promise<DemoRequestResult> {
  // Bots get a normal answer, so they don't learn how to avoid the check
  if (data.extra) return { ok: true, error: null };
  try {
    await rateLimit(`demo:${ip}`, 5, 60 * 60_000);
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
  const request: DemoRequest = {
    id: `dem_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
    name: data.name,
    email: data.email,
    workshop: data.workshop || undefined,
    message: data.message,
    status: "new",
    createdAt: new Date().toISOString(),
  };
  const sql = await db();
  await sql`
    insert into docs (tenant_id, collection, id, data)
    values (${GLOBAL_TENANT}, 'demo_requests', ${request.id}, ${sql.json(request as never)})`;
  return { ok: true, error: null };
}
