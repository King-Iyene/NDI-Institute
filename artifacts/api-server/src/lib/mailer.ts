import { Resend } from "resend";

export interface MailResult { ok: boolean; error?: string }

export async function sendMail(msg: { to: string; subject: string; html: string; text: string }): Promise<MailResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "Email is not set up (RESEND_API_KEY is missing)" };
  const from = process.env.RESEND_FROM_EMAIL ?? "NDI Registry <onboarding@resend.dev>";
  try {
    const result = await new Resend(key).emails.send({ from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text });
    if (result.error) return { ok: false, error: result.error.message };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: String(err?.message ?? err) };
  }
}
