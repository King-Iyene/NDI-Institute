import { appBaseUrl } from "./accounts";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function layout(opts: { heading: string; intro: string; body?: string; button?: { label: string; url: string }; footer?: string }) {
  const base = appBaseUrl();
  const logo = base ? `${base}/email-logo.png` : null;
  const button = opts.button
    ? `<p style="margin:28px 0"><a href="${esc(opts.button.url)}" style="background:#FF6A2B;color:#ffffff;text-decoration:none;font-weight:600;padding:13px 26px;border-radius:8px;display:inline-block">${esc(opts.button.label)}</a></p>
       <p style="font-size:13px;color:#5d6b64;margin:0 0 4px">If the button does not work, copy this link into your browser:</p>
       <p style="font-size:13px;word-break:break-all;margin:0"><a href="${esc(opts.button.url)}" style="color:#0c3b2e">${esc(opts.button.url)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f5f6f4;font-family:Arial,Helvetica,sans-serif;color:#0f1f18">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f4;padding:24px 12px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td bgcolor="#0c3b2e" style="background:#0c3b2e;padding:24px 28px">
${logo ? `<img src="${esc(logo)}" alt="Niger Delta Innovate" width="110" height="44" style="display:block;border:0;width:110px;height:44px;color:#ffffff;font-size:16px;font-weight:700">` : `<div style="color:#ffffff;font-size:18px;font-weight:700">Niger Delta Innovate</div>`}
<div style="margin-top:12px;color:#c9d6cf;font-size:13px;letter-spacing:.02em">Niger Delta Institute of Digital Technology</div>
</td></tr>
<tr><td style="padding:30px 28px;font-size:15px;line-height:1.6">
<h1 style="font-size:22px;margin:0 0 14px">${esc(opts.heading)}</h1>
<p style="margin:0 0 12px">${opts.intro}</p>${opts.body ?? ""}${button}
</td></tr>
<tr><td style="padding:18px 28px;background:#fafbfa;font-size:12px;color:#8a968f">${opts.footer ?? "If you were not expecting this email, you can ignore it."}<br>Niger Delta Innovate Ltd/Gte · Port Harcourt, Rivers State</td></tr>
</table></td></tr></table></body></html>`;
}

export function studentWelcomeEmail(o: { firstName: string; email: string; password: string; loginUrl: string }) {
  const name = o.firstName || "there";
  const creds = `<table cellpadding="0" cellspacing="0" style="margin:16px 0;background:#f5f6f4;border-radius:8px;width:100%"><tr><td style="padding:16px 18px;font-size:14px">
<div style="color:#5d6b64;font-size:12px;text-transform:uppercase;letter-spacing:.06em">Email</div><div style="font-weight:600;margin-bottom:12px">${esc(o.email)}</div>
<div style="color:#5d6b64;font-size:12px;text-transform:uppercase;letter-spacing:.06em">Password</div><div style="font-family:Consolas,Menlo,monospace;font-size:17px;font-weight:700;letter-spacing:.04em">${esc(o.password)}</div>
</td></tr></table><p style="margin:0;font-size:13px;color:#5d6b64">For your security, please change this password after you sign in (open your name at the top right, then Change password). Do not share it with anyone.</p>`;
  return {
    subject: "Your NDI student portal login",
    html: layout({ heading: `Welcome, ${name}`, intro: "Thank you for applying to the Niger Delta Institute of Digital Technology. Your student portal account is ready. Use these details to sign in:", body: creds, button: { label: "Sign in to the portal", url: o.loginUrl } }),
    text: `Welcome, ${name}\n\nThank you for applying to the Niger Delta Institute of Digital Technology. Your student portal account is ready.\n\nEmail: ${o.email}\nPassword: ${o.password}\n\nSign in: ${o.loginUrl}\n\nPlease change your password after you sign in. Do not share it with anyone.`,
  };
}

export function staffInviteEmail(o: { firstName: string; roleLabel: string; setupUrl: string; invitedBy: string; days: number }) {
  const name = o.firstName || "there";
  return {
    subject: `You have been added to the NDI portal as ${o.roleLabel}`,
    html: layout({
      heading: `Welcome, ${name}`,
      intro: `${esc(o.invitedBy)} has created a <strong>${esc(o.roleLabel)}</strong> account for you on the NDI learning portal. Choose your password to get started.`,
      button: { label: "Create your password", url: o.setupUrl },
      footer: `This link works for ${o.days} days and can be used once. If you were not expecting this email, you can ignore it.`,
    }),
    text: `Welcome, ${name}\n\n${o.invitedBy} has created a ${o.roleLabel} account for you on the NDI learning portal.\n\nCreate your password: ${o.setupUrl}\n\nThis link works for ${o.days} days and can be used once.`,
  };
}

export function passwordLinkEmail(o: { firstName: string; url: string; hours: number; byAdmin: boolean }) {
  const name = o.firstName || "there";
  const hours = o.hours >= 48 ? `${Math.round(o.hours / 24)} days` : `${o.hours} hours`;
  return {
    subject: "Set your NDI portal password",
    html: layout({
      heading: `Hello, ${name}`,
      intro: o.byAdmin ? "An administrator sent you a link to set the password for your NDI portal account." : "We received a request to reset the password for your NDI portal account.",
      button: { label: "Set your password", url: o.url },
      footer: `This link works for ${hours} and can be used once. If you did not ask for this, you can ignore this email and your password will stay the same.`,
    }),
    text: `Hello, ${name}\n\n${o.byAdmin ? "An administrator sent you a link to set the password for your NDI portal account." : "We received a request to reset the password for your NDI portal account."}\n\nSet your password: ${o.url}\n\nThis link works for ${hours} and can be used once. If you did not ask for this, ignore this email.`,
  };
}
