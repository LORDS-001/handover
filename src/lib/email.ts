import nodemailer, { type Transporter } from "nodemailer";
import type { Config } from "./config";

let transport: Transporter | undefined;

export function emailConfigured(config: Config) {
  return Boolean(config.SMTP_HOST && config.SMTP_USER && config.SMTP_PASS);
}

function transporter(config: Config) {
  transport ??= nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    auth: { user: config.SMTP_USER, pass: config.SMTP_PASS },
  });
  return transport;
}

/** The sign-in email. Plain words, one button, the link in text as a fallback. */
export async function sendSignInEmail(config: Config, to: string, link: string) {
  const from = config.EMAIL_FROM ?? `Handover <${config.SMTP_USER}>`;
  const text = [
    "Here's your link to sign in to Handover:",
    "",
    link,
    "",
    "It works once and expires in 15 minutes.",
    "If you didn't ask for this, you can ignore this email. Nobody can sign in without the link.",
  ].join("\n");
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f3f4f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0e1220">
  <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">
    <tr><td>
      <p style="margin:0 0 8px;font-size:20px;font-weight:700">Sign in to Handover</p>
      <p style="margin:0 0 24px;font-size:15px;line-height:22px;color:#575e6b">Tap the button to sign in. It works once and expires in 15 minutes.</p>
      <a href="${link}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:12px">Sign in</a>
      <p style="margin:24px 0 0;font-size:13px;line-height:20px;color:#696e79">Button not working? Paste this into your browser:<br><span style="word-break:break-all">${link}</span></p>
      <p style="margin:16px 0 0;font-size:13px;line-height:20px;color:#696e79">If you didn't ask for this, ignore this email. Nobody can sign in without the link.</p>
    </td></tr>
  </table></body></html>`;
  await transporter(config).sendMail({ from, to, subject: "Your Handover sign-in link", text, html });
}
