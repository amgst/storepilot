import { adminEmails, env } from "./env.js";

/** Emails the admins through Resend, if RESEND_API_KEY and ADMIN_EMAILS are set. Never throws. */
export async function notifyAdmins(subject: string, text: string): Promise<void> {
  if (!env.RESEND_API_KEY || adminEmails.size === 0) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.NOTIFY_FROM, to: [...adminEmails], subject, text }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("Admin email failed:", res.status, await res.text().catch(() => ""));
  } catch (err) {
    console.error("Admin email failed:", err);
  }
}
