import { mutate, newId, now } from "./cms/store";

/**
 * Email delivery through Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Without RESEND_API_KEY (the prototype), messages are only recorded in the CMS "outbox"
 * so reviewers can see exactly what would be sent from Admin → Email outbox.
 */
export async function sendEmail({ html, ...msg }: { to: string; subject: string; text: string; kind: string; html?: string }) {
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
      // One-click unsubscribe header (Gmail/Yahoo bulk-sender requirement) when the message carries an unsubscribe link.
      ...(unsubscribeUrl(msg.text) ? { headers: { "List-Unsubscribe": `<${unsubscribeUrl(msg.text)}>` } } : {}),
    }),
  });
  if (!res.ok) console.error("[email] Resend rejected message", res.status, msg.kind); // never log the key or body
  return { delivered: res.ok };
}

const unsubscribeUrl = (text: string) => text.match(/https?:\/\/\S+\/newsletter\/unsubscribe\?token=[\w-]+/)?.[0];

export const siteUrl  = () => process.env["SITE_URL"] ?? "http://localhost:4000";
