import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, passwordTokensTable } from "@workspace/db";
import { and, eq, isNull, gt } from "drizzle-orm";
import { signToken, requireAuth } from "../lib/auth";
import { sendMail } from "../lib/mailer";
import { passwordLinkEmail } from "../lib/email-templates";
import { normalizeEmail, isEmail, hashToken, issueToken, recentTokenCount, setPasswordUrl, MIN_PASSWORD, RESET_TTL_HOURS } from "../lib/accounts";

const router = Router();

const publicUser = (u: typeof usersTable.$inferSelect) => ({
  id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role, avatar: u.avatar, bio: u.bio, phone: u.phone,
});

router.post("/auth/login", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;
    if (!email || typeof password !== "string" || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    res.json({ token: signToken({ userId: user.id, email: user.email, role: user.role }), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/auth/me", requireAuth, async (req, res) => {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
    if (!user) { res.status(404).json({ error: "User not found" }); return; }
    res.json(publicUser(user));
  } catch {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

async function findValidToken(raw: unknown) {
  if (typeof raw !== "string" || raw.length < 20 || raw.length > 200) return null;
  const [row] = await db.select({ token: passwordTokensTable, user: usersTable })
    .from(passwordTokensTable)
    .innerJoin(usersTable, eq(usersTable.id, passwordTokensTable.userId))
    .where(and(eq(passwordTokensTable.tokenHash, hashToken(raw)), isNull(passwordTokensTable.usedAt), gt(passwordTokensTable.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
}

const EXPIRED = "This link is invalid or has expired. Please ask for a new one.";

router.post("/auth/forgot-password", async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (isEmail(email)) {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
      if (user && (await recentTokenCount(user.id, 60)) < 3) {
        const url = setPasswordUrl(await issueToken(user.id, "reset", RESET_TTL_HOURS));
        if (url) {
          const mail = passwordLinkEmail({ firstName: user.firstName, url, hours: RESET_TTL_HOURS, byAdmin: false });
          const sent = await sendMail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text });
          if (!sent.ok) console.error("Password reset email failed:", sent.error);
        } else console.error("Password reset email skipped: APP_URL is not configured");
      }
    }
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.json({ ok: true });
  }
});

router.post("/auth/password-token/check", async (req, res) => {
  try {
    const found = await findValidToken(req.body?.token);
    if (!found) { res.status(400).json({ error: EXPIRED }); return; }
    res.json({ firstName: found.user.firstName, email: found.user.email, purpose: found.token.purpose });
  } catch { res.status(500).json({ error: "Something went wrong. Please try again." }); }
});

router.post("/auth/set-password", async (req, res) => {
  try {
    const { token, password } = req.body ?? {};
    if (typeof password !== "string" || password.length < MIN_PASSWORD) {
      res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters` });
      return;
    }
    const found = await findValidToken(token);
    if (!found) { res.status(400).json({ error: EXPIRED }); return; }

    const claimed = await db.update(passwordTokensTable).set({ usedAt: new Date() })
      .where(and(eq(passwordTokensTable.id, found.token.id), isNull(passwordTokensTable.usedAt))).returning({ id: passwordTokensTable.id });
    if (claimed.length === 0) { res.status(400).json({ error: EXPIRED }); return; }

    const [user] = await db.update(usersTable).set({ password: await bcrypt.hash(password, 10), updatedAt: new Date() })
      .where(eq(usersTable.id, found.user.id)).returning();
    res.json({ token: signToken({ userId: user.id, email: user.email, role: user.role }), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not set the password. Please try again." });
  }
});

export default router;
