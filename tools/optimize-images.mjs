// Creates smaller WebP copies next to every JPG/PNG in public/images:
//   1.jpg  ->  1.jpg.600.webp, 1.jpg.1200.webp
// (the source extension stays in the name, so 1.jpg and 1.png never collide)
// The site picks one of them through `srcset` (see src/app/image-set.ts), so phones and small
// tiles download ~50-250 KB instead of the ~800 KB original. The originals are never changed and
// stay the largest `srcset` candidate and the only file in the full-screen viewers, so enlarged
// images keep full quality (a 1920px WebP is barely smaller than the 2000px JPG but visibly softer).
// A copy is never larger than its source (no upscaling), so a narrow source gets the same
// file under several names.
//
// Run after adding or replacing images:   npm run images:optimize
// Re-encode everything:                   npm run images:optimize -- --force
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// Keep in sync with IMAGE_WIDTHS in src/app/image-set.ts.
const WIDTHS = [600, 1200];
const QUALITY = 85;
const SOURCE = /\.(jpe?g|png)$/i;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images');
const force = process.argv.includes('--force');

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (SOURCE.test(entry.name)) yield full;
  }
}

let made = 0;
let skipped = 0;
let bytesBefore = 0;
let bytesAfter = 0;

for (const file of walk(root)) {
    const srcTime = fs.statSync(file).mtimeMs;
  bytesBefore += fs.statSync(file).size;

  for (const width of WIDTHS) {
    const out = `${file}.${width}.webp`;
    if (!force && fs.existsSync(out) && fs.statSync(out).mtimeMs >= srcTime) {
      skipped++;
      continue;
    }
    await sharp(file)
      .rotate() // honour EXIF orientation
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: QUALITY, effort: 5, smartSubsample: true })
      .toFile(out);
    made++;
  }
  bytesAfter += fs.statSync(`${file}.${WIDTHS[1]}.webp`).size;
}

const mb = (n) => (n / 1048576).toFixed(1);
console.log(`created ${made}, up to date ${skipped}`);
console.log(`originals ${mb(bytesBefore)} MB; the ${WIDTHS[1]}px copies total ${mb(bytesAfter)} MB`);
