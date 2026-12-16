import { randomBytes } from "node:crypto";
import { z } from "zod";
import { mutate, newId, now } from "../cms/store";
import { contact } from "../../app/core/site";
import { cleanMobile, EMAIL_RE, MOBILE_RE, NAME_RE } from "../../shared/validation";
import { renderContactConfirmation, renderContactNotification, renderDonorNotification, renderDonorThanks } from "../contact-email";
import { sendEmail, siteUrl } from "../email";
import { rateLimit } from "../security/rate-limit";

export type FormState = { ok: boolean; message: string; devLink?: string } | null;

const CONSENT_TEXT = "I agree to receive the Nueva Asha Foundation newsletter by email. I can unsubscribe at any time.";
const NOTIFY_TO = () => process.env["CONTACT_NOTIFY_EMAIL"]?.trim().replace(/^(["'])(.*)\1$/, "$2") || "admin@nuevaasha.org";

const email = z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254);

/* ───────────── Newsletter: subscribe (double opt-in) ───────────── */

export async function subscribe(_prev: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you!" }; // honeypot: silently drop bots
  if (!(await rateLimit("subscribe", 5, 10 * 60_000))) return { ok: false, message: "Too many attempts. Please try again later." };

  const parsed = z.object({ email, consent: z.literal("on", { message: "Please tick the consent box to subscribe." }) }).safeParse({
    email: fd.get("email"),
    consent: fd.get("consent"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const token = randomBytes(24).toString("base64url");
  const status = await mutate((cms) => {
    const existing = cms.subscribers.find((s) => s.email === parsed.data.email);
    if (existing?.status === "subscribed") return "already";
    const at = now();
    if (existing) {
      Object.assign(existing, { status: "pending", token, consentAt: at, consentText: CONSENT_TEXT, unsubscribedAt: null });
      cms.consentEvents.unshift({ id: newId(), subscriberId: existing.id, type: "consent_given", at });
    } else {
      const id = newId();
      cms.subscribers.unshift({
        id,
        email: parsed.data.email,
        status: "pending",
        consentText: CONSENT_TEXT,
        consentAt: at,
        verifiedAt: null,
        unsubscribedAt: null,
        source: "website form",
        token,
      });
      cms.consentEvents.unshift({ id: newId(), subscriberId: id, type: "consent_given", at });
    }
    return "pending";
  });

  // Same response either way, so the form can't be used to discover who is subscribed.
  const generic = "Almost there! Please check your inbox and click the link to confirm your subscription.";
  if (status === "already") return { ok: true, message: generic };

  const link = `${siteUrl()}/newsletter/confirm?token=${token}`;
  await sendEmail({
    to: parsed.data.email,
    kind: "newsletter-verification",
    subject: "Please confirm your Nueva Asha Foundation newsletter subscription",
    text: `Thank you for your interest in Nueva Asha Foundation.\n\nPlease confirm your subscription:\n${link}\n\nIf you did not request this, ignore this email and you will not be subscribed.`,
  });
  return { ok: true, message: generic, devLink: process.env["NODE_ENV"] !== "production" ? `/newsletter/confirm?token=${token}` : undefined };
}

/* ───────────── Newsletter: confirm / unsubscribe (POST only, never on GET) ───────────── */

export async function confirmSubscription(_prev: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") ?? "");
  const sub = await mutate((cms) => {
    const s = cms.subscribers.find((x) => x.token === token && x.status === "pending");
    if (!s) return null;
    s.status = "subscribed";
    s.verifiedAt = now();
    cms.consentEvents.unshift({ id: newId(), subscriberId: s.id, type: "verified", at: s.verifiedAt });
    return { email: s.email, token: s.token };
  });
  if (!sub) return { ok: false, message: "This confirmation link is invalid or has already been used." };
  await sendEmail({
    to: sub.email,
    kind: "newsletter-welcome",
    subject: "You're subscribed to Nueva Asha Foundation updates",
    text: `Thank you for subscribing. You'll receive our newsletters and other updates.\n\nUnsubscribe at any time: ${siteUrl()}/newsletter/unsubscribe?token=${sub.token}`,
  });
  return { ok: true, message: "Thank you! Your subscription is confirmed." };
}

export async function unsubscribe(_prev: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") ?? "");
  const email = await mutate((cms) => {
    const s = cms.subscribers.find((x) => x.token === token && x.status !== "unsubscribed");
    if (!s) return null;
    s.status = "unsubscribed";
    s.unsubscribedAt = now();
    cms.consentEvents.unshift({ id: newId(), subscriberId: s.id, type: "unsubscribed", at: s.unsubscribedAt });
    return s.email;
  });
  if (!email) return { ok: false, message: "This link is invalid, or you are already unsubscribed." };
  await sendEmail({ to: email, kind: "newsletter-unsubscribed", subject: "You have been unsubscribed", text: "You will no longer receive the Nueva Asha Foundation newsletter." });
  return { ok: true, message: "You have been unsubscribed. We're sorry to see you go." };
}

/* ───────────── Contact form ───────────── */

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100).regex(NAME_RE, "Please use letters only in your name."),
  email: email.regex(EMAIL_RE, "Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .max(20)
    .transform(cleanMobile)
    .refine((v) => !v || MOBILE_RE.test(v), "Please enter a valid 10-digit mobile number."),
  subject: z.string().trim().min(3, "Please enter a subject.").max(150),
  message: z.string().trim().min(10, "Please write a slightly longer message.").max(5000),
});

export async function submitContact(_prev: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you! We'll be in touch soon." };
  if (!(await rateLimit("contact", 5, 10 * 60_000))) return { ok: false, message: "Too many messages. Please try again later." };

  const parsed = contactSchema.safeParse(Object.fromEntries(["name", "email", "phone", "subject", "message"].map((k) => [k, fd.get(k) ?? ""])));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const m = parsed.data;

  const id = newId();
  await mutate((cms) => {
    cms.messages.unshift({ id, createdAt: now(), status: "new", ...m });
  });

  const details = { id, ...m, receivedAt: new Date() };
  const notice = renderContactNotification(details, siteUrl());
  await sendEmail({ to: NOTIFY_TO(), kind: "contact-notification", replyTo: m.email, ...notice });
  const thanks = renderContactConfirmation(details, siteUrl());
  await sendEmail({ to: m.email, kind: "contact-confirmation", replyTo: contact.email, ...thanks });
  return { ok: true, message: "Thank you! Your message has been sent. We'll be in touch soon." };
}

/* ───────────── Donate form ───────────── */

const personName = (label: string) =>
  z.string().trim().min(2, `Please enter your ${label}.`).max(100).regex(NAME_RE, `Please use letters only in your ${label}.`);

const donorSchema = z.object({
  firstName: personName("first name"),
  lastName: personName("last name"),
  email: email.regex(EMAIL_RE, "Please enter a valid email address."),
  phone: z.string().transform(cleanMobile).refine((v) => MOBILE_RE.test(v), "Please enter a valid 10-digit mobile number."),
});

export async function submitDonor(_prev: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you! We'll be in touch soon." };
  if (!(await rateLimit("donor", 5, 10 * 60_000))) return { ok: false, message: "Too many attempts. Please try again later." };

  const parsed = donorSchema.safeParse(Object.fromEntries(["firstName", "lastName", "email", "phone"].map((k) => [k, fd.get(k) ?? ""])));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;

  // Saved alongside contact messages so staff see it in Admin → Contact messages.
  const id = newId();
  await mutate((cms) => {
    cms.messages.unshift({
      id,
      createdAt: now(),
      status: "new",
      name: `${d.firstName} ${d.lastName}`,
      email: d.email,
      phone: d.phone,
      subject: "Donation enquiry (Donate page)",
      message: `${d.firstName} ${d.lastName} filled in the Donate Now form and was emailed the bank and UPI details.`,
    });
  });

  const details = { id, ...d, receivedAt: new Date() };
  await sendEmail({ to: NOTIFY_TO(), kind: "donor-notification", replyTo: d.email, ...renderDonorNotification(details, siteUrl()) });
  await sendEmail({ to: d.email, kind: "donor-thanks", replyTo: contact.email, ...renderDonorThanks(details, siteUrl()) });
  return { ok: true, message: "Thank you! We've emailed you the bank and UPI details to complete your donation." };
}
