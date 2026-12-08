import { CDN_CLOUD, CDN_FILES } from './cdn-config';

/**
 * Image URL via Cloudinary's CDN: automatic WebP/AVIF (f_auto), smart compression (q_auto) and
 * resized to `width` (never upscaled). Handles:
 * - site images (/images/...) uploaded with `npm run cdn:upload` -> nueva-asha/site/...
 * - admin uploads (already https://res.cloudinary.com/.../image/upload/...)
 * Anything else (or a site image not uploaded yet) is returned unchanged.
 */
export function cdn(src: string, width?: number): string {
  if (!src) return src;
  const t = `f_auto,q_auto${width ? `,c_limit,w_${width}` : ''}`;

  const ver = CDN_FILES[src];
  if (CDN_CLOUD && ver !== undefined) {
    const id = src.replace(/^\/images\//, '').replace(/\.[a-z0-9]+$/i, '');
    return `https://res.cloudinary.com/${CDN_CLOUD}/image/upload/${t}/v${ver}/nueva-asha/site/${id}`;
  }

  const m = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.*)$/.exec(src);
  if (m && !/^(f_|q_|c_|w_)/.test(m[2])) return `${m[1]}${t}/${m[2]}`;
  return src;
}

const WIDTHS = [480, 800, 1200, 1600, 2000];

/** `srcset` for responsive images, or null when the image isn't on Cloudinary (no resizing possible). */
export function cdnSrcset(src: string, max = 2000): string | null {
  if (cdn(src, 1) === src) return null;
  return WIDTHS.filter((w) => w <= max)
    .map((w) => `${cdn(src, w)} ${w}w`)
    .join(', ');
}
