// Fails if de.json or tr.json is missing a key (or array length) that en.json has.
import { readFileSync, existsSync } from 'node:fs';

const load = (l) => JSON.parse(readFileSync(new URL(`../src/i18n/${l}.json`, import.meta.url), 'utf8'));
const en = load('en');
let problems = 0;

function walk(a, b, path, lang) {
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || b.length !== a.length) { console.error(`[${lang}] ${path}: array mismatch`); problems++; return; }
    a.forEach((v, i) => walk(v, b[i], `${path}[${i}]`, lang));
  } else if (a && typeof a === 'object') {
    if (!b || typeof b !== 'object') { console.error(`[${lang}] ${path}: missing`); problems++; return; }
    for (const k of Object.keys(a)) walk(a[k], b[k], path ? `${path}.${k}` : k, lang);
  } else if (b === undefined) {
    console.error(`[${lang}] ${path}: missing`); problems++;
  }
}

for (const lang of ['de', 'tr']) {
  if (!existsSync(new URL(`../src/i18n/${lang}.json`, import.meta.url))) { console.warn(`[${lang}] file not created yet`); continue; }
  walk(en, load(lang), '', lang);
}
if (problems) { console.error(`${problems} problem(s)`); process.exit(1); }
console.log('i18n keys OK');
