/**
 * Smaller WebP copies of every image, made by `npm run images:optimize` (tools/optimize-images.mjs):
 * `images/x/1.jpg` also exists as `1.jpg.600.webp`, `1.jpg.1200.webp` and `1.jpg.1920.webp`.
 * Use the result as `[srcset]` next to `[src]`; the original stays the fallback, and the
 * browser downloads the smallest copy that is sharp enough for the slot (`sizes`).
 */

// Keep in sync with WIDTHS in tools/optimize-images.mjs.
export const IMAGE_WIDTHS = [600, 1200, 1920] as const;

/** `srcset` value for a JPG/PNG under images/, or null when no copies exist (e.g. SVG, other sites). */
export function imageSrcset(src: string | null | undefined): string | null {
  if (!src || !/^images\/.+\.(jpe?g|png)$/i.test(src)) return null;
  return IMAGE_WIDTHS.map((w) => `${src}.${w}.webp ${w}w`).join(', ');
}
