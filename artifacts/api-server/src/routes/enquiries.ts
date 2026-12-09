import { Router, type IRouter } from "express";
import { db, enquiriesTable, insertEnquirySchema, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { sendMail } from "../lib/mailer";
import { studentWelcomeEmail } from "../lib/email-templates";
import { normalizeEmail, isEmail, splitName, generatePassword, createUser, loginUrl, newStudentsInLastHour } from "../lib/accounts";

const router: IRouter = Router();

const NOTIFY_EMAIL = "info@nigerdeltainnovate.org";
const MAX_NEW_STUDENTS_PER_HOUR = 40;

type AccountOutcome = "created and login details emailed" | "already had an account" | "not created: too many applications this hour" | "not created: login email could not be sent";

async function createStudentFromApplication(name: string, rawEmail: string): Promise<AccountOutcome | null> {
  const email = normalizeEmail(rawEmail);
  if (!isEmail(email)) return null;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing) return "already had an account";
  if ((await newStudentsInLastHour()) >= MAX_NEW_STUDENTS_PER_HOUR) return "not created: too many applications this hour";

  const url = loginUrl();
  const { firstName, lastName } = splitName(name);
  const password = generatePassword();
  const user = await createUser({ email, firstName, lastName, role: "student", password });

  const mail = url ? studentWelcomeEmail({ firstName, email, password, loginUrl: url }) : null;
  const sent = mail ? await sendMail({ to: email, subject: mail.subject, html: mail.html, text: mail.text }) : { ok: false, error: "APP_URL is not set" };
  if (!sent.ok) {
    console.error("Student login email failed:", sent.error);
    await db.delete(usersTable).where(eq(usersTable.id, user.id));
    return "not created: login email could not be sent";
  }
  return "created and login details emailed";
}

router.post("/enquiries", async (req, res) => {
  const parsed = insertEnquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid enquiry data", details: parsed.error.issues });
    return;
  }

  const data = parsed.data;
  let enquiry: typeof enquiriesTable.$inferSelect | null = null;
  try {
    [enquiry] = await db.insert(enquiriesTable).values(data).returning();
  } catch (err) {
    console.error("Could not save the enquiry to the database:", err);
  }

  const isAdmissions = data.type === "admissions";
  let account: AccountOutcome | null = null;
  if (isAdmissions) {
    try { account = await createStudentFromApplication(data.name, data.email); }
    catch (err) { console.error("Could not create the student account:", err); }
  }

  const subject = isAdmissions
    ? `New enquiry: ${data.name} · ${data.programme ?? "Undecided"}`
    : `Diploma interest: ${data.name} · ${data.field ?? "Undecided"}`;

  const lines = [`Name: ${data.name}`, `Email: ${data.email}`, `Phone / WhatsApp: ${data.phone}`];
  if (isAdmissions) {
    lines.push(
      `Programme: ${data.programme ?? "—"}`,
      `Mode of study: ${data.mode ?? "—"}`,
      `Location: ${data.location ?? "—"}`,
      `Note: ${data.note ?? "—"}`,
      `Portal account: ${account ?? "not created"}`,
    );
  } else {
    lines.push(`Field: ${data.field ?? "—"}`, `Current position: ${data.status ?? "—"}`);
  }

  const notified = await sendMail({ to: NOTIFY_EMAIL, subject, html: `<pre style="font-family:Arial,sans-serif;font-size:14px">${lines.join("\n").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`, text: lines.join("\n") });
  if (!notified.ok) console.error("Registry notification failed:", notified.error);

  if (!enquiry && !notified.ok) {
    res.status(500).json({ error: "We could not record your details. Please try again or email us directly." });
    return;
  }
  res.status(201).json(enquiry ?? { received: true });
});

export default router;
