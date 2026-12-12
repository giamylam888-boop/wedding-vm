// Netlify Edge Function: chèn Open Graph / SEO phía server từ bản ĐÃ XUẤT BẢN,
// để Zalo, Messenger, Facebook đọc được ảnh bìa + tên cô dâu chú rể + ngày cưới.
// Không bao giờ đưa tên khách mời hay dữ liệu RSVP vào metadata.
import type { Config, Context } from '@netlify/edge-functions';

declare const Netlify: { env: { get(name: string): string | undefined } };

const esc = (s: string) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

interface Seo {
  title?: string;
  description?: string;
  favicon?: string;
  ogImage?: string;
  shareTitle?: string;
  shareDescription?: string;
  heroImage?: string | null;
  couple?: { bride?: string; groom?: string; date?: string };
}

let cache: { at: number; seo: Seo | null } | null = null;

async function loadSeo(): Promise<Seo | null> {
  if (cache && Date.now() - cache.at < 60_000) return cache.seo;
  const url = Netlify.env.get('VITE_SUPABASE_URL');
  const anon = Netlify.env.get('VITE_SUPABASE_ANON_KEY');
  const slug = (Netlify.env.get('VITE_WEDDING_SLUG') || 'main').toLowerCase();
  if (!url || !anon) return null;
  try {
    const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/get_published_seo`, {
      method: 'POST',
      headers: { apikey: anon, authorization: `Bearer ${anon}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_slug: slug }),
      signal: AbortSignal.timeout(2500),
    });
    const seo = r.ok ? ((await r.json()) as Seo | null) : null;
    cache = { at: Date.now(), seo };
    return seo;
  } catch {
    return cache?.seo ?? null;
  }
}

export default async (req: Request, context: Context) => {
  const res = await context.next();
  const type = res.headers.get('content-type') || '';
  if (!type.includes('text/html')) return res;

  const url = new URL(req.url);
  const isInvite = url.pathname.startsWith('/invite/');
  const isAdmin = /^\/(admin|editor)(\/|$)/.test(url.pathname);
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  if (isInvite || isAdmin) headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');

  let html = await res.text();
  const seo = isAdmin ? null : await loadSeo();
  const site = (Netlify.env.get('VITE_PUBLIC_SITE_URL') || url.origin).replace(/\/$/, '');

  const couple = seo?.couple?.bride && seo?.couple?.groom ? `${seo.couple.bride} & ${seo.couple.groom}` : '';
  const dateText = seo?.couple?.date ? seo.couple.date.split('-').reverse().join('.') : '';
  const title = isAdmin ? 'Wedding Editor' : seo?.title || (couple ? `${couple} · ${dateText}` : 'Thiệp cưới');
  const desc = seo?.description || 'Trân trọng kính mời bạn đến chung vui cùng chúng mình.';
  const shareTitle = seo?.shareTitle || title;
  const shareDesc = seo?.shareDescription || (dateText ? `${couple} · ${dateText}` : desc);
  const image = seo?.ogImage || seo?.heroImage || '';
  // Link cá nhân hóa: og:url trỏ về trang chung (không lộ token trong metadata)
  const canonical = `${site}/`;

  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="icon" href="${esc(seo?.favicon || '/favicon.svg')}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="vi_VN" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta property="og:title" content="${esc(shareTitle)}" />`,
    `<meta property="og:description" content="${esc(shareDesc)}" />`,
    image ? `<meta property="og:image" content="${esc(image)}" />` : '',
    image ? `<meta property="og:image:alt" content="${esc(couple || shareTitle)}" />` : '',
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${esc(shareTitle)}" />`,
    `<meta name="twitter:description" content="${esc(shareDesc)}" />`,
    image ? `<meta name="twitter:image" content="${esc(image)}" />` : '',
    isInvite || isAdmin ? `<meta name="robots" content="noindex, nofollow" />` : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  html = html.replace(/<!--SEO_START-->[\s\S]*?<!--SEO_END-->/, `<!--SEO_START-->\n    ${tags}\n    <!--SEO_END-->`);
  return new Response(html, { status: res.status, headers });
};

export const config: Config = {
  path: ['/', '/invite/*', '/admin', '/admin/*', '/editor', '/editor/*'],
  excludedPath: ['/assets/*', '/*.js', '/*.css', '/*.svg', '/*.png', '/*.ico'],
};
