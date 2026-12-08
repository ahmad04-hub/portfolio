// Builds the profile photo files from photo-original.jpeg (which is never committed).
// Crop only: no retouching. sharp writes no metadata unless asked to (no EXIF, GPS, camera,
// XMP, IPTC or ICC profile); pixels are converted to sRGB first.
// Usage: node scripts/images.mjs
import sharp from 'sharp';
import { mkdir, stat } from 'node:fs/promises';

const SRC = 'photo-original.jpeg';
const OUT = 'public/images';
// Square crop centred on the face, in pixels of the upright (EXIF-rotated) 4284×5712 photo.
const CROP = { left: 857, top: 678, width: 2356, height: 2356 };

await mkdir(OUT, { recursive: true });
const base = () => sharp(SRC).rotate().extract(CROP).toColourspace('srgb');

const jobs = [
  [`${OUT}/ahmad-saeedy-400.webp`, (s) => s.resize(400).webp({ quality: 80, effort: 6 })],
  [`${OUT}/ahmad-saeedy-800.webp`, (s) => s.resize(800).webp({ quality: 78, effort: 6 })],
  [`${OUT}/ahmad-saeedy-800.jpg`, (s) => s.resize(800).jpeg({ quality: 78, mozjpeg: true })],
];
for (const [file, fn] of jobs) {
  await fn(base()).toFile(file);
  const { size } = await stat(file);
  console.log(`${file}  ${(size / 1024).toFixed(1)} KB`);
}
