/**
 * Form rules shared by the browser (instant feedback) and the server (zod schemas re-check them),
 * so a message shown on screen always matches what the server would say.
 */

/** Letters in any script (Hindi names too), spaces, dots, apostrophes, hyphens. */
export const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
export const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i;
/** Indian mobile (optionally +91 / 91 / 0 prefix) or any international number written with +. */
export const PHONE_RE = /^(?:(?:\+?91|0)?[6-9]\d{9}|\+\d{8,15})$/;

export const phoneDigits = (v: string) => v.replace(/[\s()-]/g, '');
/** What the phone boxes accept: a 10-digit Indian mobile number starting 6–9. */
export const MOBILE_RE = /^[6-9]\d{9}$/;

/**
 * Keeps a phone box to digits only, max 10. A pasted "+91 98765 43210" or "098765 43210"
 * becomes "9876543210"; typing an 11th digit is simply ignored.
 */
export function cleanMobile(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
}

export type Rule = (value: string) => string | null;

const len = (v: string) => v.trim().length;

export const rules = {
  name:
    (label = 'name'): Rule =>
    (v) =>
      !len(v) ? `Please enter your ${label}.` : len(v) < 2 ? `Your ${label} looks too short.` : len(v) > 100 ? `Please keep your ${label} under 100 characters.` : !NAME_RE.test(v.trim()) ? `Please use letters only in your ${label}.` : null,
  email: (): Rule => (v) =>
    !len(v) ? 'Please enter your email address.' : len(v) > 254 || !EMAIL_RE.test(v.trim()) ? 'Please enter a valid email address, like name@example.com.' : null,
  phone:
    (required: boolean): Rule =>
    (v) =>
      !len(v)
        ? required ? 'Please enter your phone number.' : null
        : v.trim().length !== 10
          ? 'Please enter a 10-digit mobile number.'
          : !MOBILE_RE.test(v.trim())
            ? 'Mobile numbers start with 6, 7, 8 or 9.'
            : null,
  text:
    (label: string, min: number, max: number): Rule =>
    (v) =>
      !len(v) ? `Please enter ${label}.` : len(v) < min ? `Please write a little more (at least ${min} characters).` : len(v) > max ? `Please keep it under ${max} characters.` : null,
};
