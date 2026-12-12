import type { CSSProperties } from 'react';
import type { CustomFont, TextStyle, WeddingConfig } from '../config/types';

export type FontCategory = 'serif' | 'sans' | 'script';

export interface LibraryFont {
  family: string;
  category: FontCategory;
  weights: number[];
}

/** Thư viện font đề xuất. Mỗi font + weight được KIỂM TRA THỰC TẾ trong trình duyệt
 *  (verifyVietnamese) trước khi hiển thị trong Font Picker. */
export const FONT_LIBRARY: LibraryFont[] = [
  // Luxury Serif
  { family: 'Playfair Display', category: 'serif', weights: [400, 500, 600, 700, 800, 900] },
  { family: 'Cormorant Garamond', category: 'serif', weights: [300, 400, 500, 600, 700] },
  { family: 'Bodoni Moda', category: 'serif', weights: [400, 500, 600, 700, 800, 900] },
  { family: 'Lora', category: 'serif', weights: [400, 500, 600, 700] },
  { family: 'Noto Serif Display', category: 'serif', weights: [300, 400, 500, 600, 700] },
  { family: 'EB Garamond', category: 'serif', weights: [400, 500, 600, 700, 800] },
  { family: 'Prata', category: 'serif', weights: [400] },
  // Modern Sans-serif
  { family: 'Be Vietnam Pro', category: 'sans', weights: [300, 400, 500, 600, 700] },
  { family: 'Montserrat', category: 'sans', weights: [300, 400, 500, 600, 700] },
  { family: 'Manrope', category: 'sans', weights: [300, 400, 500, 600, 700] },
  { family: 'Inter', category: 'sans', weights: [300, 400, 500, 600, 700] },
  { family: 'Mulish', category: 'sans', weights: [300, 400, 500, 600, 700] },
  { family: 'Lexend', category: 'sans', weights: [300, 400, 500, 600, 700] },
  { family: 'Noto Sans', category: 'sans', weights: [300, 400, 500, 600, 700] },
  // Handwritten & Script
  { family: 'Dancing Script', category: 'script', weights: [400, 500, 600, 700] },
  { family: 'Great Vibes', category: 'script', weights: [400] },
  { family: 'Allura', category: 'script', weights: [400] },
  { family: 'Pacifico', category: 'script', weights: [400] },
  { family: 'Charm', category: 'script', weights: [400, 700] },
  { family: 'Pattaya', category: 'script', weights: [400] },
];

export const CATEGORY_LABEL: Record<FontCategory | 'custom', string> = {
  serif: 'Luxury Serif',
  sans: 'Modern Sans',
  script: 'Script & Viết tay',
  custom: 'Font tải lên',
};

const FALLBACK: Record<FontCategory, string> = {
  serif: '"Cormorant Garamond", "Noto Serif", Georgia, serif',
  sans: '"Be Vietnam Pro", "Noto Sans", system-ui, sans-serif',
  script: '"Great Vibes", "Dancing Script", cursive',
};

export function fontStack(family: string | undefined, customFonts: CustomFont[] = []): string | undefined {
  if (!family) return undefined;
  const lib = FONT_LIBRARY.find((f) => f.family === family);
  if (lib) return `"${family}", ${FALLBACK[lib.category]}`;
  if (customFonts.some((f) => f.family === family)) return `"${family}", ${FALLBACK.sans}`;
  return `"${family}", ${FALLBACK.sans}`;
}

// ---------------- Nạp font ----------------
const loadedLinks = new Set<string>();

function googleCssUrl(family: string, weights: number[]) {
  const ws = [...new Set(weights)].sort((a, b) => a - b);
  const fam = family.replace(/ /g, '+');
  const axis = ws.length === 1 && ws[0] === 400 ? '' : `:wght@${ws.join(';')}`;
  return `https://fonts.googleapis.com/css2?family=${fam}${axis}&display=swap`;
}

/** Nạp 1 font từ thư viện (chỉ các weight hợp lệ để tránh lỗi 400 của Google Fonts). */
export function loadLibraryFont(family: string, weights?: number[]) {
  const lib = FONT_LIBRARY.find((f) => f.family === family);
  if (!lib) return;
  const ws = (weights?.length ? weights : lib.weights).filter((w) => lib.weights.includes(w));
  const valid = ws.length ? ws : [lib.weights.includes(400) ? 400 : lib.weights[0]];
  const href = googleCssUrl(family, valid);
  if (loadedLinks.has(href)) return;
  loadedLinks.add(href);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

const customLoaded = new Set<string>();
export async function loadCustomFont(f: CustomFont): Promise<void> {
  const key = `${f.family}|${f.url}`;
  if (customLoaded.has(key)) return;
  customLoaded.add(key);
  try {
    const face = new FontFace(f.family, `url(${JSON.stringify(f.url)}) format("${f.format}")`, {
      weight: f.weight ? String(f.weight) : '100 900',
      display: 'swap',
    });
    await face.load();
    document.fonts.add(face);
  } catch (e) {
    customLoaded.delete(key);
    console.warn('Không thể nạp font', f.family, e);
  }
}

/** Duyệt toàn bộ config để nạp đúng các font + weight đang được sử dụng. */
export function collectFontUsage(cfg: WeddingConfig): Map<string, Set<number>> {
  const map = new Map<string, Set<number>>();
  const add = (family?: string, weight = 400) => {
    if (!family) return;
    if (!map.has(family)) map.set(family, new Set());
    map.get(family)!.add(weight);
  };
  add(cfg.fonts.heading, 500);
  add(cfg.fonts.body, 400);
  add(cfg.fonts.body, 500);
  add(cfg.fonts.script, 400);
  const walk = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      if (typeof o.font === 'string') add(o.font, typeof o.weight === 'number' ? o.weight : 400);
      Object.values(o).forEach(walk);
    }
  };
  walk(cfg.envelope);
  walk(cfg.sections);
  return map;
}

export function ensureConfigFonts(cfg: WeddingConfig) {
  for (const cf of cfg.customFonts) void loadCustomFont(cf);
  for (const [family, weights] of collectFontUsage(cfg)) {
    if (FONT_LIBRARY.some((f) => f.family === family)) {
      // luôn nạp kèm 400 để chữ thường có sẵn
      loadLibraryFont(family, [...weights, 400]);
    }
  }
}

// ---------------- Kiểm tra dấu tiếng Việt ----------------
export const VN_SAMPLE =
  'ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ' +
  'ĂÂĐÊÔƠƯÀẢÃÁẠẰẲẴẮẶẦẨẪẤẬÈẺẼÉẸỀỂỄẾỆÌỈĨÍỊÒỎÕÓỌỒỔỖỐỘỜỞỠỚỢÙỦŨÚỤỪỬỮỨỰỲỶỸÝỴ';

let canvas: HTMLCanvasElement | null = null;

/**
 * Kiểm tra thực tế: với từng ký tự có dấu, đo chiều rộng khi font fallback là monospace và serif.
 * Nếu font thật sự có glyph, hai kết quả giống nhau; nếu thiếu, trình duyệt rơi về fallback
 * khác nhau → chiều rộng khác nhau → font KHÔNG đạt.
 */
export function glyphCoverage(family: string, weight: number, text = VN_SAMPLE): { ok: boolean; missing: string[] } {
  canvas = canvas || document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return { ok: false, missing: [] };
  const missing: string[] = [];
  for (const ch of Array.from(new Set(Array.from(text)))) {
    ctx.font = `${weight} 48px "${family}", monospace`;
    const a = ctx.measureText(ch).width;
    ctx.font = `${weight} 48px "${family}", serif`;
    const b = ctx.measureText(ch).width;
    ctx.font = `${weight} 48px "${family}", cursive`;
    const c = ctx.measureText(ch).width;
    if (Math.abs(a - b) > 0.01 || Math.abs(a - c) > 0.01) missing.push(ch);
  }
  return { ok: missing.length === 0, missing };
}

const CACHE_KEY = 'wi_font_verify_v1';
type VerifyCache = Record<string, boolean>; // "Family|weight" -> ok
function readCache(): VerifyCache {
  try {
    return JSON.parse(sessionStorage.getItem(CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}
function writeCache(c: VerifyCache) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch {
    /* ignore */
  }
}

async function loadWeightFor(family: string, weight: number, timeoutMs = 6000): Promise<boolean> {
  const t = new Promise<boolean>((r) => setTimeout(() => r(false), timeoutMs));
  const l = document.fonts
    .load(`${weight} 48px "${family}"`, VN_SAMPLE)
    .then((faces) => faces.length > 0)
    .catch(() => false);
  return Promise.race([l, t]);
}

/** Trả về danh sách weight ĐẠT chuẩn tiếng Việt cho một font thư viện. */
export async function verifyLibraryFont(font: LibraryFont): Promise<number[]> {
  const cache = readCache();
  const result: number[] = [];
  const toCheck = font.weights.filter((w) => cache[`${font.family}|${w}`] === undefined);
  if (toCheck.length) {
    loadLibraryFont(font.family, font.weights);
    for (const w of toCheck) {
      const loaded = await loadWeightFor(font.family, w);
      // Chỉ ghi nhớ kết quả khi font đã tải được (lỗi mạng thì lần sau kiểm tra lại)
      if (loaded) cache[`${font.family}|${w}`] = glyphCoverage(font.family, w).ok;
    }
    writeCache(cache);
  }
  for (const w of font.weights) if (cache[`${font.family}|${w}`]) result.push(w);
  return result;
}

export async function verifyCustomFont(f: CustomFont): Promise<boolean> {
  await loadCustomFont(f);
  const w = f.weight || 400;
  const ok = await loadWeightFor(f.family, w);
  return ok && glyphCoverage(f.family, w).ok;
}

export function textStyleToCss(s: TextStyle | undefined, customFonts: CustomFont[] = [], desktop = false): CSSProperties {
  if (!s) return {};
  const size = desktop && s.sizeDesktop ? s.sizeDesktop : s.size;
  return {
    fontFamily: fontStack(s.font, customFonts),
    fontSize: size ? `${size}px` : undefined,
    fontWeight: s.weight,
    letterSpacing: s.letterSpacing !== undefined ? `${s.letterSpacing}em` : undefined,
    lineHeight: s.lineHeight,
    textAlign: s.align,
    textTransform: s.transform && s.transform !== 'none' ? s.transform : undefined,
    color: s.color || undefined,
    fontStyle: s.italic ? 'italic' : undefined,
    opacity: s.opacity,
    textShadow: s.shadow || undefined,
  };
}
