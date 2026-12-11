import { bank, contact } from "../app/core/site";
import { cdn } from "../shared/cdn";

/**
 * Contact-form emails (staff notification + visitor confirmation).
 * Email clients ignore <style> blocks and modern CSS, so the layout is a 600px table with inline styles.
 * Every visitor-supplied value goes through esc(): nobody can inject HTML into these emails.
 */

// Logo colours (same palette as the website).
const C = { leaf: "#3c783c", leafDark: "#1a3b1c", leafLight: "#eef5ec", violet: "#6450a0", violetLight: "#f3f0f9", gold: "#ffc850", goldDark: "#9a6b0c", cream: "#f9f8f5", sand: "#f0ede6", ink: "#152417", muted: "#566258", line: "#e6e2d8" };
const SERIF = "font-family:Georgia,'Times New Roman',serif;";
const SANS = "font-family:Arial,Helvetica,sans-serif;";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const multiline = (s: string) => esc(s).replace(/\r?\n/g, "<br>");

export type ContactDetails = { id: string; name: string; email: string; phone: string; subject: string; message: string; receivedAt: Date };

const istTime = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";
const refOf = (id: string) => `NAF-${id.replace(/[^a-z0-9]/gi, "").slice(-6).toUpperCase()}`;
/** wa.me needs digits with country code; 10-digit numbers are assumed Indian. */
const waNumber = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d.replace(/^0+/, "");
};

/** Email clients don't all support WebP/AVIF, so ask Cloudinary for a PNG. */
const logoUrl = (base: string) => {
  const u = cdn("/images/logo.png", 160);
  return u.startsWith("http") ? u.replace("f_auto", "f_png") : `${base}${u}`;
};

const button = (href: string, label: string, bg: string, color = "#ffffff") =>
  `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 20px;border-radius:999px;background:${bg};${SANS}font-size:14px;font-weight:bold;color:${color};text-decoration:none;">${esc(label)}</a>`;

const detailRow = (label: string, value: string) =>
  `<tr>
    <td valign="top" style="padding:10px 0;width:120px;border-bottom:1px solid ${C.line};${SANS}font-size:13px;font-weight:bold;color:${C.muted};">${esc(label)}</td>
    <td valign="top" style="padding:10px 0;border-bottom:1px solid ${C.line};${SANS}font-size:15px;color:${C.ink};">${value}</td>
  </tr>`;

function layout(o: { base: string; preheader: string; eyebrow: string; title: string; body: string; footer: string }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.title)}</title></head>
<body style="margin:0;padding:0;background:${C.sand};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.sand};"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${C.line};">
  <tr><td style="height:6px;background:${C.violet};font-size:0;line-height:0;">&nbsp;</td></tr>
  <tr><td style="padding:24px 32px 8px;">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td valign="middle" style="padding-right:12px;"><img src="${esc(logoUrl(o.base))}" alt="Nueva Asha Foundation" width="44" style="display:block;width:44px;height:auto;border:0;" /></td>
      <td valign="middle"><p style="margin:0;${SERIF}font-size:20px;font-weight:bold;color:${C.violet};">Nueva Asha</p><p style="margin:2px 0 0;${SANS}font-size:10px;font-weight:bold;letter-spacing:3px;color:${C.violet};opacity:0.8;">FOUNDATION</p></td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:20px 32px 4px;">
    <p style="margin:0;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.goldDark};">${esc(o.eyebrow)}</p>
    <p style="margin:8px 0 0;${SERIF}font-size:26px;line-height:1.25;color:${C.leafDark};">${esc(o.title)}</p>
  </td></tr>
  <tr><td style="padding:16px 32px 28px;">${o.body}</td></tr>
  <tr><td style="padding:22px 32px;background:${C.leafLight};${SANS}font-size:12px;line-height:1.7;color:${C.muted};">${o.footer}</td></tr>
</table>
</td></tr></table></body></html>`;
}

const orgFooter = (base: string) =>
  `<strong style="color:${C.leafDark};">Nueva Asha Foundation</strong> &middot; Creating Opportunities, Building Lives<br>
${esc(contact.address)}<br>
<a href="${esc(contact.phoneHref)}" style="color:${C.leaf};text-decoration:none;">${esc(contact.phone)}</a> &middot;
<a href="mailto:${esc(contact.email)}" style="color:${C.leaf};text-decoration:none;">${esc(contact.email)}</a> &middot;
<a href="${esc(base)}" style="color:${C.leaf};text-decoration:none;">${esc(base.replace(/^https?:\/\//, ""))}</a> &middot;
<a href="${esc(contact.instagram)}" style="color:${C.leaf};text-decoration:none;">Instagram</a>`;

/** Sent to the foundation's inbox. Reply-To is the visitor, so "Reply" answers them directly. */
export function renderContactNotification(m: ContactDetails, baseUrl: string) {
  const base = baseUrl.replace(/\/$/, "");
  const ref = refOf(m.id);
  const when = istTime(m.receivedAt);
  const replySubject = `Re: ${m.subject} [${ref}]`;
  const replyHref = `mailto:${m.email}?subject=${encodeURIComponent(replySubject)}`;

  const details =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line};">` +
    detailRow("Name", esc(m.name)) +
    detailRow("Email", `<a href="${esc(replyHref)}" style="color:${C.violet};">${esc(m.email)}</a>`) +
    detailRow("Phone", m.phone ? `<a href="tel:${esc(m.phone.replace(/[^\d+]/g, ""))}" style="color:${C.violet};">${esc(m.phone)}</a>` : `<span style="color:${C.muted};">Not provided</span>`) +
    detailRow("Subject", `<strong>${esc(m.subject)}</strong>`) +
    detailRow("Received", esc(when)) +
    detailRow("Reference", esc(ref)) +
    detailRow("Source", "Contact form on the website") +
    `</table>`;

  const message = `<p style="margin:24px 0 8px;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.muted};">Message</p>
<div style="padding:18px 20px;border-left:4px solid ${C.gold};border-radius:8px;background:${C.cream};${SANS}font-size:15px;line-height:1.7;color:${C.ink};">${multiline(m.message)}</div>`;

  const actions = `<p style="margin:26px 0 10px;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.muted};">Quick actions</p>
${button(replyHref, "Reply by email", C.violet)}${m.phone ? button(`tel:${m.phone.replace(/[^\d+]/g, "")}`, "Call", C.leaf) + button(`https://wa.me/${waNumber(m.phone)}`, "WhatsApp", "#25a244") : ""}${button(`${base}/admin/messages`, "Open in admin", C.sand, C.leafDark)}
<p style="margin:14px 0 0;${SANS}font-size:13px;color:${C.muted};">Tip: just press <strong>Reply</strong> in your mail app &mdash; it goes straight to ${esc(m.name)}.</p>`;

  const html = layout({
    base,
    preheader: `${m.name}: ${m.message.slice(0, 120)}`,
    eyebrow: "New website enquiry",
    title: m.subject,
    body: `<p style="margin:0 0 18px;${SANS}font-size:15px;line-height:1.6;color:${C.ink};"><strong>${esc(m.name)}</strong> sent a message through the contact form.</p>${details}${message}${actions}`,
    footer: `This notification was sent automatically by the Nueva Asha Foundation website. A copy is saved in Admin &rarr; Contact messages.`,
  });

  const text = [
    "NEW WEBSITE ENQUIRY",
    "",
    `Name:      ${m.name}`,
    `Email:     ${m.email}`,
    `Phone:     ${m.phone || "Not provided"}`,
    `Subject:   ${m.subject}`,
    `Received:  ${when}`,
    `Reference: ${ref}`,
    "",
    "MESSAGE",
    m.message,
    "",
    "—",
    "Reply to this email to answer the sender directly.",
    `Admin: ${base}/admin/messages`,
  ].join("\n");

  return { subject: `New enquiry: ${m.subject} — ${m.name} [${ref}]`, html, text };
}

/* ───────────── Donate form ───────────── */

export type DonorDetails = { id: string; firstName: string; lastName: string; email: string; phone: string; receivedAt: Date };

/** Sent to the foundation's inbox when someone fills in the Donate form. */
export function renderDonorNotification(d: DonorDetails, baseUrl: string) {
  const base = baseUrl.replace(/\/$/, "");
  const ref = refOf(d.id);
  const name = `${d.firstName} ${d.lastName}`;
  const when = istTime(d.receivedAt);
  const replyHref = `mailto:${d.email}?subject=${encodeURIComponent(`Thank you for supporting Nueva Asha Foundation [${ref}]`)}`;

  const details =
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line};">` +
    detailRow("Name", `<strong>${esc(name)}</strong>`) +
    detailRow("Email", `<a href="${esc(replyHref)}" style="color:${C.violet};">${esc(d.email)}</a>`) +
    detailRow("Phone", `<a href="tel:+91${esc(d.phone)}" style="color:${C.violet};">+91 ${esc(d.phone)}</a>`) +
    detailRow("Received", esc(when)) +
    detailRow("Reference", esc(ref)) +
    detailRow("Source", "Donate page on the website") +
    `</table>`;

  const next = `<div style="margin-top:22px;padding:16px 20px;border-left:4px solid ${C.gold};border-radius:8px;background:${C.cream};${SANS}font-size:14px;line-height:1.7;color:${C.ink};">
<strong>Next step:</strong> this person wants to donate. The website has already emailed them the bank and UPI details.
Please contact them to thank them, help with the payment, and send the receipt (80G, if applicable) once the money arrives.</div>`;

  const actions = `<p style="margin:26px 0 10px;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.muted};">Quick actions</p>
${button(replyHref, "Email donor", C.violet)}${button(`tel:+91${d.phone}`, "Call", C.leaf)}${button(`https://wa.me/91${d.phone}`, "WhatsApp", "#25a244")}${button(`${base}/admin/messages`, "Open in admin", C.sand, C.leafDark)}`;

  const html = layout({
    base,
    preheader: `${name} (+91 ${d.phone}) wants to donate.`,
    eyebrow: "New donation enquiry",
    title: `${name} wants to donate`,
    body: `<p style="margin:0 0 18px;${SANS}font-size:15px;line-height:1.6;color:${C.ink};">Someone filled in the <strong>Donate Now</strong> form on the website.</p>${details}${next}${actions}`,
    footer: `This notification was sent automatically by the Nueva Asha Foundation website. A copy is saved in Admin &rarr; Contact messages.`,
  });

  const text = [
    "NEW DONATION ENQUIRY",
    "",
    `Name:      ${name}`,
    `Email:     ${d.email}`,
    `Phone:     +91 ${d.phone}`,
    `Received:  ${when}`,
    `Reference: ${ref}`,
    "",
    "The donor has been emailed the bank and UPI details. Please contact them to thank them and help with the payment.",
    `Admin: ${base}/admin/messages`,
  ].join("\n");

  return { subject: `New donation enquiry: ${name} [${ref}]`, html, text };
}

/** Sent to the donor: thank-you plus everything they need to pay (bank transfer, UPI ID, QR code). */
export function renderDonorThanks(d: DonorDetails, baseUrl: string) {
  const base = baseUrl.replace(/\/$/, "");
  const ref = refOf(d.id);
  const qr = (() => {
    const u = cdn("/images/donate-qr.jpg", 360);
    return u.startsWith("http") ? u.replace("f_auto", "f_jpg") : `${base}${u}`;
  })();

  const bankRow = (label: string, value: string) =>
    `<tr><td style="padding:7px 0;width:130px;${SANS}font-size:13px;color:${C.muted};">${esc(label)}</td><td style="padding:7px 0;${SANS}font-size:15px;font-weight:bold;color:${C.ink};">${esc(value)}</td></tr>`;

  const body = `<p style="margin:0 0 14px;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">Dear ${esc(d.firstName)},</p>
<p style="margin:0 0 14px;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">Thank you for choosing to support Nueva Asha Foundation. Your generosity helps girls in Bihar stay in school, continue to higher education and build independent lives.</p>
<p style="margin:0 0 22px;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">You can make your donation using either option below. A member of our team will also contact you shortly.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:12px;background:${C.violetLight};"><tr><td style="padding:18px 22px;">
  <p style="margin:0 0 8px;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.violet};">Option 1 &middot; Bank transfer</p>
  <table role="presentation" cellpadding="0" cellspacing="0">
    ${bankRow("Account name", bank.accountName)}${bankRow("Account number", bank.accountNumber)}${bankRow("IFSC", bank.ifsc)}${bankRow("Bank / branch", `ICICI Bank, ${bank.branch}`)}
  </table>
</td></tr></table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;border-radius:12px;background:${C.leafLight};"><tr>
  <td valign="middle" style="padding:18px 22px;">
    <p style="margin:0 0 8px;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.leaf};">Option 2 &middot; UPI</p>
    <p style="margin:0 0 6px;${SANS}font-size:13px;color:${C.muted};">UPI ID</p>
    <p style="margin:0 0 10px;${SANS}font-size:18px;font-weight:bold;color:${C.ink};">${esc(bank.upi)}</p>
    <p style="margin:0;${SANS}font-size:13px;line-height:1.6;color:${C.muted};">Pay from any UPI app (GPay, PhonePe, Paytm, BHIM), or scan the QR code.</p>
  </td>
  <td valign="middle" align="right" style="padding:14px 18px 14px 0;width:130px;"><img src="${esc(qr)}" alt="UPI QR code for ${esc(bank.upi)}" width="120" style="display:block;width:120px;height:auto;border:0;border-radius:8px;" /></td>
</tr></table>

<p style="margin:22px 0 0;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">After paying, please share the transaction ID or a screenshot on <a href="${esc(bank.whatsapp)}" style="color:${C.violet};font-weight:bold;text-decoration:none;">WhatsApp (${esc(contact.phone)})</a> or by email to <a href="mailto:${esc(bank.ceoEmail)}" style="color:${C.violet};font-weight:bold;text-decoration:none;">${esc(bank.ceoEmail)}</a>, quoting reference <strong style="color:${C.violet};">${esc(ref)}</strong>, so we can send your receipt.</p>

<p style="margin:22px 0 10px;">${button(bank.whatsapp, "Share payment on WhatsApp", "#25a244")}${button(`${base}/projects`, "See the impact of your gift", C.leaf)}</p>

<p style="margin:18px 0 0;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">With gratitude,<br><strong>Team Nueva Asha Foundation</strong><br><span style="color:${C.muted};">Patna, Bihar</span></p>`;

  const html = layout({
    base,
    preheader: `Thank you, ${d.firstName}! Here are the bank and UPI details for your donation.`,
    eyebrow: `Reference ${ref}`,
    title: "Thank you for your support",
    body,
    footer: `${orgFooter(base)}<br><br>You are receiving this one-time email because this address was entered in the Donate form on our website. If this wasn't you, please ignore it.`,
  });

  const text = [
    `Dear ${d.firstName},`,
    "",
    "Thank you for choosing to support Nueva Asha Foundation. Your generosity helps girls in Bihar stay in school and build independent lives.",
    "",
    "OPTION 1 · BANK TRANSFER",
    `Account name:   ${bank.accountName}`,
    `Account number: ${bank.accountNumber}`,
    `IFSC:           ${bank.ifsc}`,
    `Bank / branch:  ICICI Bank, ${bank.branch}`,
    "",
    "OPTION 2 · UPI",
    `UPI ID: ${bank.upi}`,
    "",
    `After paying, please share the transaction ID on WhatsApp (${contact.phone}) or email ${bank.ceoEmail}, quoting reference ${ref}, so we can send your receipt.`,
    "",
    "With gratitude,",
    "Team Nueva Asha Foundation, Patna, Bihar",
    "",
    "—",
    contact.address,
    `${contact.phone} · ${contact.email} · ${base}`,
  ].join("\n");

  return { subject: `Thank you for supporting Nueva Asha Foundation [${ref}]`, html, text };
}

/** Sent to the visitor as an acknowledgement, with a copy of their message. */
export function renderContactConfirmation(m: ContactDetails, baseUrl: string) {
  const base = baseUrl.replace(/\/$/, "");
  const ref = refOf(m.id);
  const firstName = m.name.split(/\s+/)[0];

  const body = `<p style="margin:0 0 14px;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">Dear ${esc(firstName)},</p>
<p style="margin:0 0 14px;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">Thank you for reaching out to Nueva Asha Foundation. We have received your message and a member of our team will get back to you as soon as possible.</p>
<p style="margin:0 0 22px;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">Your reference number is <strong style="color:${C.violet};">${esc(ref)}</strong>. Please mention it if you write to us again about this.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:12px;background:${C.violetLight};"><tr><td style="padding:18px 20px;">
  <p style="margin:0 0 6px;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.violet};">Your message</p>
  <p style="margin:0 0 10px;${SANS}font-size:15px;font-weight:bold;color:${C.ink};">${esc(m.subject)}</p>
  <p style="margin:0;${SANS}font-size:14px;line-height:1.7;color:${C.ink};">${multiline(m.message)}</p>
</td></tr></table>

<p style="margin:24px 0 8px;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">Need to talk sooner? Call or WhatsApp us on <a href="${esc(contact.phoneHref)}" style="color:${C.violet};font-weight:bold;text-decoration:none;">${esc(contact.phone)}</a>.</p>

<p style="margin:22px 0 10px;${SANS}font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.muted};">While you wait</p>
${button(`${base}/projects`, "See our work", C.leaf)}${button(`${base}/donate`, "Support a girl's education", C.violet)}${button(bank.whatsapp, "WhatsApp us", "#25a244")}

<p style="margin:24px 0 0;${SANS}font-size:15px;line-height:1.7;color:${C.ink};">With warm regards,<br><strong>Team Nueva Asha Foundation</strong><br><span style="color:${C.muted};">Patna, Bihar</span></p>`;

  const html = layout({
    base,
    preheader: `We've received your message (ref ${ref}) and will reply soon.`,
    eyebrow: `Reference ${ref}`,
    title: "Thank you for contacting us",
    body,
    footer: `${orgFooter(base)}<br><br>You are receiving this one-time email because this address was entered in the contact form on our website. If this wasn't you, please ignore it.`,
  });

  const text = [
    `Dear ${firstName},`,
    "",
    "Thank you for reaching out to Nueva Asha Foundation. We have received your message and a member of our team will get back to you as soon as possible.",
    "",
    `Your reference number: ${ref}`,
    "",
    "YOUR MESSAGE",
    `Subject: ${m.subject}`,
    m.message,
    "",
    `Need to talk sooner? Call or WhatsApp us on ${contact.phone}.`,
    "",
    "With warm regards,",
    "Team Nueva Asha Foundation, Patna, Bihar",
    "",
    "—",
    contact.address,
    `${contact.phone} · ${contact.email} · ${base}`,
  ].join("\n");

  return { subject: `We've received your message — Nueva Asha Foundation [${ref}]`, html, text };
}
