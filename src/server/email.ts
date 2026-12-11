import { mutate, newId, now } from "./cms/store";
import { currentRequest } from "./context";
import { allowedHosts } from "./hosts";

/**
 * Email delivery through Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Without RESEND_API_KEY (the prototype), messages are only recorded in the CMS "outbox"
 * so reviewers can see exactly what would be sent from Admin → Email outbox.
 */
export async function sendEmail({ html, replyTo, ...msg }: { to: string; subject: string; text: string; kind: string; html?: string; replyTo?: string }) {
  const { delivered, status } = await deliver({ html, replyTo, ...msg });
  // Every email is recorded with what happened to it (Admin → Email outbox), so delivery problems are visible.
  await mutate((cms) => {
    cms.outbox.unshift({ id: newId(), createdAt: now(), ...msg, status });
    cms.outbox = cms.outbox.slice(0, 200);
  });
  return { delivered };
}

/** Env values pasted with surrounding quotes (common in hosting dashboards) are unwrapped. */
const env = (k: string) => process.env[k]?.trim().replace(/^(["'])(.*)\1$/, "$2") || undefined;

async function deliver({ html, replyTo, ...msg }: { to: string; subject: string; text: string; kind: string; html?: string; replyTo?: string }) {
  const key = env("RESEND_API_KEY");
  const from = env("EMAIL_FROM");
  if (!key || !from) {
    const missing = [!key && "RESEND_API_KEY", !from && "EMAIL_FROM"].filter(Boolean).join(" and ");
    return { delivered: false, status: `Not sent: ${missing} not set on the server` };
  }
  try {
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
    if (res.ok) return { delivered: true, status: "Sent via Resend" };
    // Never log the key or message body; Resend's error text (e.g. "domain is not verified") is safe and useful.
    const reason = await res.json().then((b: { message?: string }) => b?.message ?? "", () => "");
    console.error("[email] Resend rejected message", res.status, msg.kind, reason);
    return { delivered: false, status: `Rejected by Resend (${res.status}): ${reason || "no reason given"}` };
  } catch (err) {
    console.error("[email] Could not reach Resend", msg.kind, err instanceof Error ? err.message : err);
    return { delivered: false, status: "Not sent: could not reach Resend" };
  }
}

const unsubscribeUrl = (text: string) => text.match(/https?:\/\/\S+\/newsletter\/unsubscribe\?token=[\w-]+/)?.[0];

/**
 * Public address used in email links (confirm/unsubscribe, admin buttons, images).
 * 1. SITE_URL if set. 2. The address the visitor is using, but only if it's one of our own hosts
 * (a forged Host header can't plant a phishing link). 3. Vercel's production domain. 4. nuevaasha.org.
 */
export function siteUrl(): string {
  const fixed = process.env["SITE_URL"]?.trim().replace(/^(["'])(.*)\1$/, "$2");
  if (fixed) return fixed.replace(/\/$/, "");

  try {
    const { req } = currentRequest();
    const host = req.hostname;
    if (host && allowedHosts().includes(host)) {
      const port = host === "localhost" ? req.get("host")?.split(":")[1] : undefined;
      return `${host === "localhost" ? "http" : "https"}://${host}${port ? `:${port}` : ""}`;
    }
  } catch {
    /* outside a request (scripts) */
  }

  const vercel = process.env["VERCEL_PROJECT_PRODUCTION_URL"];
  return vercel ? `https://${vercel}` : "https://nuevaasha.org";
}
