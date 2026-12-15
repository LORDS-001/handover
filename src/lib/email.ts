import nodemailer, { type Transporter } from "nodemailer";
import type { Config } from "./config";
import { isDemoEmail } from "./demo";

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
  if (isDemoEmail(to)) return; // The demo shops' made-up addresses: nobody to send to.
  const from = config.EMAIL_FROM ?? `Handover <${config.SMTP_USER}>`;
  const text = [
    "Here's your link to sign in to Handover:",
    "",
    link,
    "",
    "It works once and expires in 15 minutes.",
    "If you didn't ask for this, you can ignore this email. Nobody can sign in without the link.",
  ].join("\n");
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;padding:24px;background:#f3f4f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0e1220">
  <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">
    <tr><td>
      <p style="margin:0 0 8px;font-size:20px;font-weight:700">Sign in to Handover</p>
      <p style="margin:0 0 24px;font-size:15px;line-height:22px;color:#575e6b">Tap the button to sign in. It works once and expires in 15 minutes.</p>
      <a href="${link}" style="display:inline-block;background:#3CC68A;color:#04130B;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:12px">Sign in</a>
      <p style="margin:24px 0 0;font-size:13px;line-height:20px;color:#696e79">Button not working? Paste this into your browser:<br><span style="word-break:break-all">${link}</span></p>
      <p style="margin:16px 0 0;font-size:13px;line-height:20px;color:#696e79">If you didn't ask for this, ignore this email. Nobody can sign in without the link.</p>
    </td></tr>
  </table></body></html>`;
  await transporter(config).sendMail({ from, to, subject: "Your Handover sign-in link", text, html });
}

/** Escapes text from users (item titles, shop names) before it goes into an HTML email. */
export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]!);
}

/**
 * A short update email in the same style as the sign-in email: a title, a few
 * plain lines, one button. lines are plain text; they are escaped here.
 */
export async function sendUpdateEmail(
  config: Config,
  message: { to: string; subject: string; title: string; lines: string[]; button: { label: string; url: string } },
) {
  if (isDemoEmail(message.to)) return;
  const from = config.EMAIL_FROM ?? `Handover <${config.SMTP_USER}>`;
  // The title carries the key fact ("2.47 CKB sent to your wallet"), so the plain-text copy needs it too.
  const text = [message.title, ...message.lines, `${message.button.label}: ${message.button.url}`].join("\n\n");
  const paragraphs = message.lines
    .map((l) => `<p style="margin:0 0 12px;font-size:15px;line-height:22px;color:#575e6b">${escapeHtml(l)}</p>`)
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;padding:24px;background:#f3f4f7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0e1220">
  <table role="presentation" width="100%" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px">
    <tr><td>
      <p style="margin:0 0 12px;font-size:20px;font-weight:700">${escapeHtml(message.title)}</p>
      ${paragraphs}
      <a href="${escapeHtml(message.button.url)}" style="display:inline-block;margin-top:12px;background:#3CC68A;color:#04130B;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:12px">${escapeHtml(message.button.label)}</a>
    </td></tr>
  </table></body></html>`;
  await transporter(config).sendMail({ from, to: message.to, subject: message.subject, text, html });
}
