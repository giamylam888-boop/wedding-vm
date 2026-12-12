import type { Theme } from './types';

export const PRESET_THEMES: Theme[] = [
  {
    id: 'spring-romance',
    name: 'Spring Romance',
    primary: '#F3CED6',
    secondary: '#B9C9B1',
    background: '#FFFCF8',
    text: '#514944',
  },
  {
    id: 'peach-blossom',
    name: 'Peach Blossom',
    primary: '#F8D3BF',
    secondary: '#E8D6B3',
    background: '#FFFBF6',
    text: '#5A4A42',
  },
  {
    id: 'lavender-dream',
    name: 'Lavender Dream',
    primary: '#D9CCEB',
    secondary: '#F2CFD7',
    background: '#FDFBFE',
    text: '#4E4757',
  },
  {
    id: 'something-blue',
    name: 'Something Blue',
    primary: '#C7D9EA',
    secondary: '#E6DACB',
    background: '#FCFBF8',
    text: '#434B55',
  },
  {
    id: 'vintage-rose',
    name: 'Vintage Rose',
    primary: '#D9A9AE',
    secondary: '#EFE3CF',
    background: '#FFFAF3',
    text: '#563F40',
  },
  {
    id: 'butter-garden',
    name: 'Butter Garden',
    primary: '#F6E6A8',
    secondary: '#C4D6B0',
    background: '#FFFDF5',
    text: '#4F4A3C',
  },
];

/** Màu đậm hơn một chút từ màu pastel – dùng cho nút/icon để đủ tương phản. */
export function deepen(hex: string, amount = 0.28): string {
  const c = parseHex(hex);
  if (!c) return hex;
  const f = (v: number) => Math.round(v * (1 - amount));
  return toHex(f(c[0]), f(c[1]), f(c[2]));
}

export function mix(a: string, b: string, t: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  if (!ca || !cb) return a;
  return toHex(
    Math.round(ca[0] + (cb[0] - ca[0]) * t),
    Math.round(ca[1] + (cb[1] - ca[1]) * t),
    Math.round(ca[2] + (cb[2] - ca[2]) * t),
  );
}

export function withAlpha(hex: string, alpha: number): string {
  const c = parseHex(hex);
  if (!c) return hex;
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function parseHex(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((hex || '').trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function toHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function isValidHex(v: string) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim());
}

/** Các biến CSS gốc của theme. */
export function themeVars(t: Theme): Record<string, string> {
  const accent = t.button || deepen(t.primary, 0.4);
  return {
    '--c-primary': t.primary,
    '--c-secondary': t.secondary,
    '--c-bg': t.background,
    '--c-text': t.text,
    '--c-accent': accent,
    '--c-accent-text': t.buttonText || '#FFFFFF',
    '--c-icon': t.icon || deepen(t.secondary, 0.42),
    '--c-decor': t.decor || t.primary,
    '--c-muted': mix(t.text, t.background, 0.45),
    '--c-line': mix(t.text, t.background, 0.82),
    '--c-soft': mix(t.primary, t.background, 0.65),
  };
}
