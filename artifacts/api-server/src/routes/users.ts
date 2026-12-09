import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, requireRole } from "../lib/auth";
import { sendMail } from "../lib/mailer";
import { studentWelcomeEmail, staffInviteEmail, passwordLinkEmail } from "../lib/email-templates";
import { type Role, ROLE_LABELS, normalizeEmail, isEmail, generatePassword, createUser, issueToken, setPasswordUrl, loginUrl, MIN_PASSWORD, INVITE_TTL_HOURS } from "../lib/accounts";

const router = Router();

router.get("/users", requireAuth, requireRole("admin", "super_admin"), async (req, res) => {
  try {
    const role = req.query.role as string | undefined;
    const users = await db.query.usersTable.findMany({
      ...(role ? { where: eq(usersTable.role, role as any) } : {}),
      orderBy: [desc(usersTable.createdAt)],
    });
    res.json(users.map((u) => ({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, role: u.role, avatar: u.avatar, phone: u.phone, createdAt: u.createdAt })));
  } catch { res.status(500).json({ error: "Failed to fetch users" }); }
});

const ROLES: Role[] = ["student", "teacher", "admin", "super_admin"];

router.post("/users", requireAuth, requireRole("admin", "super_admin"), async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const firstName = String(req.body?.firstName ?? "").trim().slice(0, 100);
    const lastName = String(req.body?.lastName ?? "").trim().slice(0, 100);
    const role = req.body?.role as Role;
    if (!isEmail(email) || !firstName || !lastName) { res.status(400).json({ error: "Enter a first name, last name and a valid email" }); return; }
    if (!ROLES.includes(role)) { res.status(400).json({ error: "Choose a role" }); return; }
    if (role !== "student" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Only a super admin can create teachers and admins" }); return;
    }
    const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existing) { res.status(409).json({ error: "An account with this email already exists" }); return; }

    const [creator] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
    const invitedBy = creator ? `${creator.firstName} ${creator.lastName}`.trim() : "An administrator";

    if (role === "student") {
      const password = generatePassword();
      const user = await createUser({ email, firstName, lastName, role, password });
      const url = loginUrl();
      const mail = url ? studentWelcomeEmail({ firstName, email, password, loginUrl: url }) : null;
      const sent = mail ? await sendMail({ to: email, subject: mail.subject, html: mail.html, text: mail.text }) : { ok: false, error: "APP_URL is not set" };
      res.status(201).json({ user: { id: user.id, email, firstName, lastName, role }, emailSent: sent.ok, emailError: sent.ok ? undefined : sent.error, tempPassword: sent.ok ? undefined : password });
      return;
    }

    const user = await createUser({ email, firstName, lastName, role });
    const setupUrl = setPasswordUrl(await issueToken(user.id, "invite", INVITE_TTL_HOURS));
    const mail = setupUrl ? staffInviteEmail({ firstName, roleLabel: ROLE_LABELS[role], setupUrl, invitedBy, days: INVITE_TTL_HOURS / 24 }) : null;
    const sent = mail ? await sendMail({ to: email, subject: mail.subject, html: mail.html, text: mail.text }) : { ok: false, error: "APP_URL is not set" };
    res.status(201).json({ user: { id: user.id, email, firstName, lastName, role }, emailSent: sent.ok, emailError: sent.ok ? undefined : sent.error, setupUrl: sent.ok ? undefined : setupUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create the user" });
  }
});

router.post("/users/:id/password-link", requireAuth, requireRole("admin", "super_admin"), async (req, res) => {
  try {
    const [target] = await db.select().from(usersTable).where(eq(usersTable.id, Number(req.params.id))).limit(1);
    if (!target) { res.status(404).json({ error: "User not found" }); return; }
    if (target.role !== "student" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Only a super admin can do this for teachers and admins" }); return;
    }
    const setupUrl = setPasswordUrl(await issueToken(target.id, "invite", INVITE_TTL_HOURS));
    const mail = setupUrl ? passwordLinkEmail({ firstName: target.firstName, url: setupUrl, hours: INVITE_TTL_HOURS, byAdmin: true }) : null;
    const sent = mail ? await sendMail({ to: target.email, subject: mail.subject, html: mail.html, text: mail.text }) : { ok: false, error: "APP_URL is not set" };
    res.json({ emailSent: sent.ok, emailError: sent.ok ? undefined : sent.error, setupUrl: sent.ok ? undefined : setupUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to send the link" });
  }
});

router.put("/users/:id", requireAuth, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (req.user!.userId !== targetId && !["admin", "super_admin"].includes(req.user!.role)) {
      res.status(403).json({ error: "Cannot update this user" }); return;
    }
    const { firstName, lastName, bio, phone, avatar } = req.body;
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (firstName !== undefined) updates.firstName = firstName;
    if (lastName !== undefined) updates.lastName = lastName;
    if (bio !== undefined) updates.bio = bio;
    if (phone !== undefined) updates.phone = phone;
    if (avatar !== undefined) updates.avatar = avatar;
    const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, targetId)).returning();
    res.json({ id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role, avatar: user.avatar, bio: user.bio, phone: user.phone });
  } catch { res.status(500).json({ error: "Failed to update user" }); }
});

router.put("/users/:id/role", requireAuth, requireRole("super_admin"), async (req, res) => {
  try {
    const { role } = req.body;
    if (!["student", "teacher", "admin", "super_admin"].includes(role)) {
      res.status(400).json({ error: "Invalid role" }); return;
    }
    const [user] = await db.update(usersTable).set({ role, updatedAt: new Date() }).where(eq(usersTable.id, Number(req.params.id))).returning();
    res.json({ id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role });
  } catch { res.status(500).json({ error: "Failed to update role" }); }
});

router.delete("/users/:id", requireAuth, requireRole("super_admin"), async (req, res) => {
  try {
    await db.delete(usersTable).where(eq(usersTable.id, Number(req.params.id)));
    res.json({ success: true });
  } catch { res.status(500).json({ error: "Failed to delete user" }); }
});

router.put("/users/:id/password", requireAuth, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (req.user!.userId !== targetId && !["admin", "super_admin"].includes(req.user!.role)) {
      res.status(403).json({ error: "Cannot change this password" }); return;
    }
    const { currentPassword, newPassword } = req.body;
    if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD) {
      res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters` }); return;
    }
    if (req.user!.userId !== targetId) {
      const [target] = await db.select().from(usersTable).where(eq(usersTable.id, targetId)).limit(1);
      if (!target) { res.status(404).json({ error: "User not found" }); return; }
      if (["admin", "super_admin"].includes(target.role) && req.user!.role !== "super_admin") {
        res.status(403).json({ error: "Only a super admin can change an admin's password" }); return;
      }
    }
    if (req.user!.userId === targetId) {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, targetId)).limit(1);
      const valid = await bcrypt.compare(currentPassword, user.password);
      if (!valid) { res.status(401).json({ error: "Current password is incorrect" }); return; }
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    await db.update(usersTable).set({ password: hashed, updatedAt: new Date() }).where(eq(usersTable.id, targetId));
    res.json({ success: true });
  } catch { res.status(500).json({ error: "Failed to change password" }); }
});

export default router;
