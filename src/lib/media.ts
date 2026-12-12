import { requireSupabase } from './supabase';

export type MediaKind = 'photo' | 'portrait' | 'venue' | 'decor' | 'icon' | 'font' | 'qr' | 'audio' | 'other';

export interface MediaAsset {
  id: string;
  wedding_id: string;
  kind: MediaKind;
  name: string;
  path: string;
  url: string;
  mime: string | null;
  size_bytes: number | null;
  width: number | null;
  height: number | null;
  created_at: string;
}

export const MEDIA_KIND_LABEL: Record<MediaKind, string> = {
  photo: 'Ảnh cưới',
  portrait: 'Ảnh chân dung',
  venue: 'Ảnh địa điểm',
  decor: 'Họa tiết',
  icon: 'Icon',
  font: 'Font chữ',
  qr: 'QR Code',
  audio: 'Âm thanh',
  other: 'Khác',
};

const MAX_SIDE = 2400;
const QUALITY = 0.86;

/** Tối ưu ảnh trước khi tải lên: giới hạn cạnh dài, chuyển WebP (giữ PNG/SVG/GIF trong suốt nguyên bản). */
export async function optimizeImage(file: File, maxSide = MAX_SIDE): Promise<{ blob: Blob; width: number; height: number; ext: string }> {
  const keep = /svg|gif/.test(file.type);
  if (keep || !file.type.startsWith('image/')) {
    const dim = await imageSize(file).catch(() => ({ width: 0, height: 0 }));
    return { blob: file, ...dim, ext: extOf(file.name) || 'bin' };
  }
  const bmp = await loadBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp as CanvasImageSource, 0, 0, w, h);
  if ('close' in bmp && typeof bmp.close === 'function') bmp.close();
  const hasAlpha = file.type === 'image/png';
  const type = 'image/webp';
  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, type, hasAlpha ? 0.92 : QUALITY));
  if (!blob || blob.size > file.size * 1.1) {
    // trình duyệt không hỗ trợ webp hoặc ảnh gốc đã nhỏ hơn
    return { blob: file, width: bmp.width, height: bmp.height, ext: extOf(file.name) || 'jpg' };
  }
  return { blob, width: w, height: h, ext: 'webp' };
}

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    } catch {
      /* fallback */
    }
  }
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

function imageSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

function extOf(name: string) {
  const m = /\.([a-z0-9]{2,5})$/i.exec(name);
  return m ? m[1].toLowerCase() : '';
}

function slugify(name: string) {
  return (
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/gi, 'd')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'file'
  );
}

const FONT_MIME: Record<string, string> = { ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' };
const AUDIO_MIME: Record<string, string> = { m4a: 'audio/mp4', mp3: 'audio/mpeg', wav: 'audio/wav', aac: 'audio/aac' };

export function guessKind(file: File): MediaKind {
  const ext = extOf(file.name);
  if (FONT_MIME[ext]) return 'font';
  if (file.type.startsWith('audio/') || AUDIO_MIME[ext]) return 'audio';
  return 'photo';
}

export async function uploadMedia(
  weddingId: string,
  file: File,
  kind: MediaKind,
  opts: { optimize?: boolean } = {},
): Promise<MediaAsset> {
  const sb = requireSupabase();
  let blob: Blob = file;
  let width: number | null = null;
  let height: number | null = null;
  let ext = extOf(file.name) || 'bin';
  let contentType = file.type || 'application/octet-stream';

  if (file.type.startsWith('image/') && opts.optimize !== false && kind !== 'qr' && kind !== 'icon') {
    const o = await optimizeImage(file);
    blob = o.blob;
    width = o.width;
    height = o.height;
    ext = o.ext;
    contentType = blob.type || contentType;
  } else if (file.type.startsWith('image/')) {
    const d = await imageSize(file).catch(() => null);
    width = d?.width ?? null;
    height = d?.height ?? null;
  }
  if (kind === 'font') contentType = FONT_MIME[ext] || 'application/octet-stream';
  if (kind === 'audio') contentType = AUDIO_MIME[ext] || contentType;

  const path = `${weddingId}/${kind}/${Date.now().toString(36)}-${slugify(file.name)}.${ext}`;
  const { error: upErr } = await sb.storage.from('media').upload(path, blob, {
    contentType,
    cacheControl: '31536000',
    upsert: false,
  });
  if (upErr) throw upErr;
  const { data: pub } = sb.storage.from('media').getPublicUrl(path);
  const { data, error } = await sb
    .from('media_assets')
    .insert({
      wedding_id: weddingId,
      kind,
      name: file.name,
      path,
      url: pub.publicUrl,
      mime: contentType,
      size_bytes: blob.size,
      width,
      height,
    })
    .select()
    .single();
  if (error) throw error;
  return data as MediaAsset;
}

export async function listMedia(weddingId: string, kind?: MediaKind): Promise<MediaAsset[]> {
  const sb = requireSupabase();
  let q = sb.from('media_assets').select('*').eq('wedding_id', weddingId).order('created_at', { ascending: false });
  if (kind) q = q.eq('kind', kind);
  const { data, error } = await q;
  if (error) throw error;
  return data as MediaAsset[];
}

export async function renameMedia(id: string, name: string) {
  const sb = requireSupabase();
  const { error } = await sb.from('media_assets').update({ name }).eq('id', id);
  if (error) throw error;
}

export async function deleteMedia(asset: MediaAsset) {
  const sb = requireSupabase();
  await sb.storage.from('media').remove([asset.path]);
  const { error } = await sb.from('media_assets').delete().eq('id', asset.id);
  if (error) throw error;
}

/** Thay file: tải bản mới, cập nhật bản ghi, trả về URL cũ & mới để thay trong thiết kế. */
export async function replaceMedia(asset: MediaAsset, file: File): Promise<{ oldUrl: string; asset: MediaAsset }> {
  const fresh = await uploadMedia(asset.wedding_id, file, asset.kind);
  const sb = requireSupabase();
  await sb.storage.from('media').remove([asset.path]);
  await sb.from('media_assets').delete().eq('id', asset.id);
  const { data, error } = await sb.from('media_assets').update({ name: asset.name }).eq('id', fresh.id).select().single();
  if (error) throw error;
  return { oldUrl: asset.url, asset: data as MediaAsset };
}

export function formatBytes(n: number | null) {
  if (!n) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
