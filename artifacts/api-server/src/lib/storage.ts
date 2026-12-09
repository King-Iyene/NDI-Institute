import crypto from "node:crypto";

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const PURPOSES = ["submission", "forum", "lesson"] as const;
export type Purpose = (typeof PURPOSES)[number];

export interface StorageConfig { url: string; serviceKey: string; anonKey: string; bucket: string }

export function storageConfig(): StorageConfig | null {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !serviceKey || !anonKey) return null;
  return { url, serviceKey, anonKey, bucket: process.env.SUPABASE_BUCKET || "portal-files" };
}

export function cleanFileName(name: unknown): string {
  const base = String(name ?? "").split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
  return cleaned || "file";
}

function safeSegment(name: string): string {
  const cleaned = name.normalize("NFKD").replace(/[^\w.\- ]+/g, "").replace(/\s+/g, "_").slice(-100);
  return cleaned || "file";
}

export function newObjectPath(purpose: Purpose, userId: number, fileName: string): string {
  return `${purpose}/${userId}/${crypto.randomUUID()}-${safeSegment(fileName)}`;
}

export function pathBelongsTo(path: unknown, purpose: Purpose, userId: number): path is string {
  return typeof path === "string" && path.length < 400 && !path.includes("..") && path.startsWith(`${purpose}/${userId}/`);
}

const encodePath = (p: string) => p.split("/").map(encodeURIComponent).join("/");

async function call(cfg: StorageConfig, route: string, method: string, body?: unknown) {
  const res = await fetch(`${cfg.url}/storage/v1${route}`, {
    method,
    headers: { apikey: cfg.serviceKey, Authorization: `Bearer ${cfg.serviceKey}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Storage request failed (${res.status}): ${(data as any)?.message ?? (data as any)?.error ?? "unknown error"}`);
  return data as any;
}

export async function createSignedUpload(cfg: StorageConfig, path: string): Promise<string> {
  const data = await call(cfg, `/object/upload/sign/${cfg.bucket}/${encodePath(path)}`, "POST", {});
  const token = new URL(String(data.url), "http://placeholder").searchParams.get("token");
  if (!token) throw new Error("Storage did not return an upload token");
  return token;
}

export async function createSignedDownload(cfg: StorageConfig, path: string, expiresIn: number, downloadName?: string): Promise<string> {
  const data = await call(cfg, `/object/sign/${cfg.bucket}/${encodePath(path)}`, "POST", { expiresIn });
  if (!data.signedURL) throw new Error("Storage did not return a download link");
  return `${cfg.url}/storage/v1${data.signedURL}${downloadName ? `&download=${encodeURIComponent(downloadName)}` : ""}`;
}

export async function removeObjects(paths: (string | null | undefined)[]): Promise<void> {
  const cfg = storageConfig();
  const list = paths.filter((p): p is string => !!p);
  if (!cfg || list.length === 0) return;
  try { await call(cfg, `/object/${cfg.bucket}`, "DELETE", { prefixes: list }); } catch { /* best effort */ }
}
