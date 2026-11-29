/**
 * Smaller WebP copies of every image, made by `npm run images:optimize` (tools/optimize-images.mjs):
 * `images/x/1.jpg` also exists as `1.jpg.600.webp` and `1.jpg.1200.webp`.
 * Use the result as `[srcset]` next to `[src]`; the original stays the fallback, and the
 * browser downloads the smallest copy that is sharp enough for the slot (`sizes`). The original is the
 * last candidate (most are ~2000px wide), so large slots and sharp screens get full quality.
 * Full-screen viewers should use the original only, without srcset.
 */

// Keep in sync with WIDTHS in tools/optimize-images.mjs.
export const IMAGE_WIDTHS = [600, 1200] as const;

/** `srcset` value for a JPG/PNG under images/, or null when no copies exist (e.g. SVG, other sites). */
export function imageSrcset(src: string | null | undefined): string | null {
  if (!src || !/^images\/.+\.(jpe?g|png)$/i.test(src)) return null;
  return [...IMAGE_WIDTHS.map((w) => `${src}.${w}.webp ${w}w`), `${src} 2000w`].join(', ');
}
