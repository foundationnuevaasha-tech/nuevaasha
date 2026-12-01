import { parseBody } from "../shared/rich-text";
import { monthLabel, sectionsInOrder } from "../shared/newsletter-format";
import type { Issue, Story } from "../shared/types";

/**
 * Renders a newsletter edition as an email (HTML + plain text).
 * Email clients ignore <style> blocks and modern CSS, so the layout is a 600px table with inline styles.
 * Every piece of editor text goes through esc(): editors can never inject HTML into an email.
 */

const C = { leaf950: "#0a221a", leaf700: "#1f5a38", leaf50: "#edf5f0", violet600: "#4a3c7e", gold: "#cf9632", sand: "#f0ede6", ink: "#16201c", muted: "#5b6460" };
const FONT = "font-family:Georgia,'Times New Roman',serif;";
const SANS = "font-family:Arial,Helvetica,sans-serif;";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export { monthLabel, sectionsInOrder };

/** Local /images/... paths become absolute so they load in the reader's mail app. */
const abs = (base: string, src: string) => (src.startsWith("/") ? `${base}${src}` : src);


function bodyHtml(body: string) {
  return parseBody(body)
    .map((b) => {
      if (b.t === "p") return `<p style="margin:0 0 14px;${SANS}font-size:15px;line-height:1.65;color:${C.ink};">${esc(b.text)}</p>`;
      if (b.t === "h") return `<p style="margin:18px 0 8px;${FONT}font-size:18px;color:${C.leaf950};">${esc(b.text)}</p>`;
      return `<ul style="margin:0 0 14px;padding-left:20px;${SANS}font-size:15px;line-height:1.6;color:${C.ink};">${b.items.map((li) => `<li style="margin-bottom:4px;">${esc(li)}</li>`).join("")}</ul>`;
    })
    .join("");
}

const img = (src: string, alt: string) =>
  `<img src="${esc(src)}" alt="${esc(alt)}" width="552" style="display:block;width:100%;max-width:552px;height:auto;border:0;border-radius:8px;" />`;

const button = (href: string, label: string) =>
  `<a href="${esc(href)}" style="display:inline-block;${SANS}font-size:14px;font-weight:bold;color:${C.violet600};text-decoration:none;">${esc(label)} &rarr;</a>`;

const heading = (label: string) =>
  `<tr><td style="padding:28px 24px 8px;"><p style="margin:0;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.gold};">${esc(label)}</p></td></tr>`;

const row = (inner: string) => `<tr><td style="padding:8px 24px 16px;">${inner}</td></tr>`;

export function renderIssueEmail(issue: Issue, stories: Story[], opts: { baseUrl: string; unsubscribeUrl: string | null }) {
  const base = opts.baseUrl.replace(/\/$/, "");
  const webUrl = `${base}/newsletter/issues/${issue.slug}`;
  const when = monthLabel(issue.month);
  const parts: string[] = [];

  if (issue.intro) parts.push(row(bodyHtml(issue.intro)));

  if (stories.length) {
    parts.push(heading("Beneficiary stories"));
    for (const s of stories) {
      parts.push(
        row(
          `${img(abs(base, s.image), "")}<p style="margin:14px 0 4px;${SANS}font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:${C.violet600};">${esc(s.kind)}</p>` +
            `<p style="margin:0 0 8px;${FONT}font-size:22px;line-height:1.25;color:${C.leaf950};">${esc(s.title)}</p>` +
            `<p style="margin:0 0 12px;${SANS}font-size:15px;line-height:1.65;color:${C.ink};">${esc(s.excerpt)}</p>${button(`${base}/stories/${s.slug}`, "Read the full story")}`
        )
      );
    }
  }

  for (const sec of sectionsInOrder(issue)) {
    parts.push(heading(sec.label));
    for (const it of sec.items) {
      parts.push(
        row(
          (it.image ? `${img(abs(base, it.image), it.caption || it.title)}${it.caption ? `<p style="margin:6px 0 0;${SANS}font-size:12px;color:${C.muted};">${esc(it.caption)}</p>` : ""}` : "") +
            `<p style="margin:${it.image ? "14px" : "0"} 0 8px;${FONT}font-size:19px;line-height:1.3;color:${C.leaf950};">${esc(it.title)}</p>${bodyHtml(it.body)}` +
            (it.link ? button(abs(base, it.link), "Learn more") : "")
        )
      );
    }
  }

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(issue.title)}</title></head>
<body style="margin:0;padding:0;background:${C.sand};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sand};"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;">
<tr><td style="padding:12px 24px;background:${C.sand};${SANS}font-size:12px;color:${C.muted};text-align:right;"><a href="${esc(webUrl)}" style="color:${C.muted};">View this edition on our website</a></td></tr>
<tr><td style="padding:28px 24px 20px;background:${C.leaf950};">
<p style="margin:0;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.gold};">Nueva Asha Foundation &middot; ${esc(when)}</p>
<p style="margin:10px 0 0;${FONT}font-size:30px;line-height:1.15;color:#ffffff;">${esc(issue.title)}</p></td></tr>
${issue.cover ? `<tr><td style="padding:0;"><img src="${esc(abs(base, issue.cover))}" alt="" width="600" style="display:block;width:100%;max-width:600px;height:auto;border:0;" /></td></tr>` : ""}
<tr><td style="height:12px;"></td></tr>
${parts.join("\n")}
<tr><td style="padding:24px;background:${C.leaf50};${SANS}font-size:12px;line-height:1.6;color:${C.muted};">
Nueva Asha Foundation, Patna, Bihar<br>
Stories are shared with the written consent of the people featured.<br>
${opts.unsubscribeUrl ? `You are receiving this because you subscribed on our website. <a href="${esc(opts.unsubscribeUrl)}" style="color:${C.leaf700};">Unsubscribe</a>` : "Preview: subscribers will see their unsubscribe link here."}
</td></tr></table></td></tr></table></body></html>`;

  const t: string[] = [`${issue.title}`, `Nueva Asha Foundation · ${when}`, `View on our website: ${webUrl}`, ""];
  if (issue.intro) t.push(issue.intro, "");
  if (stories.length) {
    t.push("BENEFICIARY STORIES", "");
    for (const s of stories) t.push(s.title, s.excerpt, `Read the full story: ${base}/stories/${s.slug}`, "");
  }
  for (const sec of sectionsInOrder(issue)) {
    t.push(sec.label.toUpperCase(), "");
    for (const it of sec.items) t.push(it.title, it.body, ...(it.link ? [`Learn more: ${abs(base, it.link)}`] : []), "");
  }
  t.push("—", "Nueva Asha Foundation, Patna, Bihar", "You are receiving this because you subscribed on our website.");
  if (opts.unsubscribeUrl) t.push(`Unsubscribe: ${opts.unsubscribeUrl}`);

  return { subject: `${issue.title} · ${when}`, html, text: t.join("\n") };
}
