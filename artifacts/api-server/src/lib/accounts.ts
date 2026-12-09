import crypto from "node:crypto";
import { type Request } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, passwordTokensTable } from "@workspace/db";
import { and, eq, isNull, gt, count } from "drizzle-orm";

export type Role = "student" | "teacher" | "admin" | "super_admin";
export const ROLE_LABELS: Record<Role, string> = { student: "Student", teacher: "Teacher", admin: "Admin", super_admin: "Super Admin" };

export const MIN_PASSWORD = 8;
export const INVITE_TTL_HOURS = 24 * 7;
export const RESET_TTL_HOURS = 2;

export const normalizeEmail = (e: unknown) => String(e ?? "").trim().toLowerCase();
export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 255;

export function generatePassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ", lower = "abcdefghijkmnpqrstuvwxyz", digits = "23456789";
  const all = upper + lower + digits;
  for (;;) {
    let pw = "";
    for (let i = 0; i < 12; i++) pw += all[crypto.randomInt(all.length)];
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw)) return pw;
  }
}

export const hashToken = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

export function splitName(full: string): { firstName: string; lastName: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  return { firstName: (parts[0] ?? "").slice(0, 100), lastName: parts.slice(1).join(" ").slice(0, 100) };
}

// Links in emails must never be built from request headers (that would allow password-reset poisoning).
export function appBaseUrl(): string | null {
  const explicit = process.env.APP_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  if (process.env.NODE_ENV !== "production") return "http://localhost:5173";
  return null;
}

export async function createUser(o: { email: string; firstName: string; lastName: string; role: Role; password?: string }) {
  const hash = await bcrypt.hash(o.password ?? crypto.randomBytes(24).toString("base64url"), 10);
  const [user] = await db.insert(usersTable).values({
    email: o.email, password: hash, firstName: o.firstName, lastName: o.lastName, role: o.role,
  }).returning();
  return user;
}

export async function issueToken(userId: number, purpose: "invite" | "reset", hours: number): Promise<string> {
  const now = new Date();
  await db.update(passwordTokensTable).set({ usedAt: now })
    .where(and(eq(passwordTokensTable.userId, userId), isNull(passwordTokensTable.usedAt)));
  const raw = crypto.randomBytes(32).toString("base64url");
  await db.insert(passwordTokensTable).values({
    userId, tokenHash: hashToken(raw), purpose, expiresAt: new Date(now.getTime() + hours * 3600 * 1000),
  });
  return raw;
}

export async function recentTokenCount(userId: number, minutes: number): Promise<number> {
  const since = new Date(Date.now() - minutes * 60 * 1000);
  const [row] = await db.select({ n: count() }).from(passwordTokensTable)
    .where(and(eq(passwordTokensTable.userId, userId), gt(passwordTokensTable.createdAt, since)));
  return Number(row?.n ?? 0);
}

export async function newStudentsInLastHour(): Promise<number> {
  const since = new Date(Date.now() - 3600 * 1000);
  const [row] = await db.select({ n: count() }).from(usersTable).where(and(eq(usersTable.role, "student"), gt(usersTable.createdAt, since)));
  return Number(row?.n ?? 0);
}

export function setPasswordUrl(raw: string): string | null {
  const base = appBaseUrl();
  return base ? `${base}/portal/set-password?token=${encodeURIComponent(raw)}` : null;
}

export function loginUrl(): string | null {
  const base = appBaseUrl();
  return base ? `${base}/portal/login` : null;
}

export type { Request };
