// Builds public/og-image.jpg (1200×630) for link previews.
// Lays the card out in HTML with the site's own fonts and processed photo, renders it with
// headless Edge/Chrome, then re-encodes with sharp (no metadata written).
// Usage: node scripts/og-image.mjs   (run scripts/images.mjs first)
// Set CHROME_PATH if Edge/Chrome is not at the default Windows location.
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const url = (p) => pathToFileURL(resolve(p)).href;
const inter = url('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2');
const chakra = url('node_modules/@fontsource/chakra-petch/files/chakra-petch-latin-600-normal.woff2');
const photo = url('public/images/ahmad-saeedy-800.jpg');

// A few faint stars, placed with a fixed seed so the image is reproducible.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const stars = Array.from({ length: 70 }, () => {
  const r = (rnd() * 1.2 + 0.4).toFixed(2);
  return `<circle cx="${(rnd() * 1200).toFixed(1)}" cy="${(rnd() * 630).toFixed(1)}" r="${r}" fill="#fff" opacity="${(rnd() * 0.45 + 0.15).toFixed(2)}"/>`;
}).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(${inter}) format('woff2'); font-weight: 100 900; }
@font-face { font-family: Chakra; src: url(${chakra}) format('woff2'); font-weight: 600; }
* { margin: 0; box-sizing: border-box; }
html, body { width: 1200px; height: 630px; overflow: hidden; background: #0b0b0f; }
body { position: relative; font-family: Inter, sans-serif; color: #fff; }
.stars { position: absolute; inset: 0; }
.glow { position: absolute; left: 120px; top: 95px; width: 440px; height: 440px; border-radius: 50%;
  background: radial-gradient(circle, rgba(167,199,231,.16), rgba(167,199,231,0) 68%); }
.card { position: absolute; inset: 0; display: flex; align-items: center; gap: 72px; padding: 0 96px 0 120px; }
.photo { position: relative; flex: none; width: 340px; height: 340px; }
.ring { position: absolute; inset: -12px; border-radius: 50%;
  background: conic-gradient(from 210deg, rgba(167,199,231,.95), rgba(167,199,231,.06) 35%, rgba(167,199,231,.65) 60%, rgba(167,199,231,.06) 85%, rgba(167,199,231,.95));
  -webkit-mask: radial-gradient(closest-side, transparent calc(100% - 3px), #000 calc(100% - 3px));
  filter: drop-shadow(0 0 12px rgba(167,199,231,.45)); }
.photo img { position: relative; width: 100%; height: 100%; border-radius: 50%; object-fit: cover;
  box-shadow: 0 0 0 6px #0b0b0f, 0 0 60px rgba(167,199,231,.2); }
.text { min-width: 0; }
.kicker { font-family: Chakra, sans-serif; font-weight: 600; font-size: 22px; letter-spacing: .14em; color: #a7c7e7; }
.rule { width: 72px; height: 3px; border-radius: 2px; background: #a7c7e7; margin: 26px 0 28px; box-shadow: 0 0 14px rgba(167,199,231,.6); }
h1 { font-weight: 800; font-size: 76px; line-height: 1.02; letter-spacing: -.02em; }
p { margin-top: 22px; font-weight: 500; font-size: 27px; line-height: 1.3; white-space: nowrap; color: rgba(255,255,255,.74); }
</style></head><body>
<svg class="stars" width="1200" height="630" viewBox="0 0 1200 630" aria-hidden="true">${stars}</svg>
<div class="glow"></div>
<div class="card">
  <div class="photo"><div class="ring"></div><img src="${photo}" alt=""></div>
  <div class="text">
    <div class="kicker">PORTFOLIO</div>
    <div class="rule"></div>
    <h1>Ahmad Saeedy</h1>
    <p>Software Engineer · IT &amp; Application Security</p>
  </div>
</div>
</body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'og-'));
const page = join(dir, 'og.html');
const shot = join(dir, 'og.png');
writeFileSync(page, html);
execFileSync(browser, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--allow-file-access-from-files', '--window-size=1200,630', '--virtual-time-budget=3000',
  `--screenshot=${shot}`, pathToFileURL(page).href,
], { stdio: 'ignore' });
await sharp(shot).resize(1200, 630, { fit: 'cover', position: 'top' }).jpeg({ quality: 86, mozjpeg: true }).toFile('public/og-image.jpg');
rmSync(dir, { recursive: true, force: true });
console.log(`public/og-image.jpg  ${(statSync('public/og-image.jpg').size / 1024).toFixed(1)} KB`);
