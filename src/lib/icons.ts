// Build-time icon helpers: return inline SVG strings (no runtime JS, CSP-safe).
import * as Lucide from 'lucide-static';
import * as SI from 'simple-icons';

type LucideName = keyof typeof Lucide;

/** Lucide line icon (ISC licence). Decorative by default. */
export function lucide(name: string, cls = 'icon'): string {
  const svg = (Lucide as Record<string, string>)[name];
  if (!svg) throw new Error(`Unknown Lucide icon: ${name}`);
  return svg
    .replace(/class="[^"]*"/, `class="${cls}"`)
    .replace('<svg', '<svg aria-hidden="true" focusable="false"')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Simple Icons brand logo (CC0), drawn in currentColor. */
export function brand(key: string, cls = 'icon'): string {
  const icon = (SI as Record<string, { path: string }>)[key];
  if (!icon) throw new Error(`Unknown Simple Icon: ${key}`);
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="${icon.path}"/></svg>`;
}

/** "lucide:Name" or "si:siKey" */
export function icon(ref: string, cls = 'icon'): string {
  const [set, name] = ref.split(':');
  return set === 'si' ? brand(name, cls) : lucide(name, cls);
}

export type { LucideName };
