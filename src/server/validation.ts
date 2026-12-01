import { z } from "zod";

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

/** Internal path ("/donate", not "//evil.com") or an https URL. Blocks javascript:, data:, etc. */
export const safeHref = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\/[^\s]+$/i.test(v), "Link must start with / or https://");

export const httpsUrl = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "Website must start with https://");

/** Images must come from the media library (local /images during the prototype) or our Cloudinary account. */
export const imageSrc = z
  .string()
  .trim()
  .refine((v) => /^\/images\/(?:[\w-]+\/)*[\w-][\w.-]*\.(jpe?g|png|webp|avif)$/i.test(v) || /^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\//.test(v), "Choose an image from the media library");

export const text = (max: number, msg = "This field is required.") => z.string().trim().min(1, msg).max(max);
export const optionalText = (max: number) => z.string().trim().max(max);

/** Textarea → list (one item per line). */
export const lines = z
  .string()
  .max(5000)
  .transform((v) =>
    v
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
  );
