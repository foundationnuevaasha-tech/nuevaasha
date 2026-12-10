import { mutate, newId, now } from "./cms/store";

/**
 * Email delivery through Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Without RESEND_API_KEY (the prototype), messages are only recorded in the CMS "outbox"
 * so reviewers can see exactly what would be sent from Admin → Email outbox.
 */
export async function sendEmail({ html, replyTo, ...msg }: { to: string; subject: string; text: string; kind: string; html?: string; replyTo?: string }) {
  await mutate((cms) => {
    cms.outbox.unshift({ id: newId(), createdAt: now(), ...msg });
    cms.outbox = cms.outbox.slice(0, 200);
  });

  const key = process.env["RESEND_API_KEY"];
  const from = process.env["EMAIL_FROM"];
  if (!key || !from) return { delivered: false as const };

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [msg.to],
      subject: msg.subject,
      text: msg.text,
      ...(html ? { html } : {}),
      ...(replyTo ? { reply_to: replyTo } : {}),
      // One-click unsubscribe header (Gmail/Yahoo bulk-sender requirement) when the message carries an unsubscribe link.
      ...(unsubscribeUrl(msg.text) ? { headers: { "List-Unsubscribe": `<${unsubscribeUrl(msg.text)}>` } } : {}),
    }),
  });
  if (!res.ok) {
    // Never log the key or message body; Resend's error text (e.g. "domain is not verified") is safe and useful.
    const reason = await res.json().then((b: { message?: string }) => b?.message ?? "", () => "");
    console.error("[email] Resend rejected message", res.status, msg.kind, reason);
  }
  return { delivered: res.ok };
}

const unsubscribeUrl = (text: string) => text.match(/https?:\/\/\S+\/newsletter\/unsubscribe\?token=[\w-]+/)?.[0];

export const siteUrl  = () => process.env["SITE_URL"] ?? "http://localhost:4000";
