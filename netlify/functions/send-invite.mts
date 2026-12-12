// Netlify Function: gửi email mời cưới qua Resend – CHỈ khi quản trị viên bấm gửi.
// GET  → { configured } (để giao diện hiển thị "chưa kết nối" khi thiếu cấu hình)
// POST → { guestIds: string[] } với header Authorization: Bearer <JWT quản trị>
// Dữ liệu khách được đọc bằng JWT của chính người dùng → RLS bảo đảm chỉ chủ thiệp đọc được.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const esc = (s: string) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

interface GuestRec {
  id: string;
  full_name: string;
  salutation: string;
  display_name: string;
  email: string;
  invitations: { token: string } | { token: string }[] | null;
  weddings: { published_config: Record<string, any> | null; draft_config: Record<string, any> } | null;
}

export default async (req: Request) => {
  const RESEND = process.env.RESEND_API_KEY;
  const FROM = process.env.EMAIL_FROM;
  const SUPA = (process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const ANON = process.env.VITE_SUPABASE_ANON_KEY || '';
  const configured = Boolean(RESEND && FROM && SUPA && ANON);

  if (req.method === 'GET') return Response.json({ configured });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  if (!configured) {
    return Response.json({ configured: false, error: 'Chưa cấu hình dịch vụ email (RESEND_API_KEY, EMAIL_FROM).' }, { status: 501 });
  }

  const auth = req.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return Response.json({ error: 'Chưa đăng nhập' }, { status: 401 });

  let body: { guestIds?: unknown; origin?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Dữ liệu không hợp lệ' }, { status: 400 });
  }
  const ids = Array.isArray(body.guestIds) ? body.guestIds.filter((x): x is string => typeof x === 'string' && UUID.test(x)).slice(0, 200) : [];
  if (!ids.length) return Response.json({ error: 'Không có khách mời hợp lệ' }, { status: 400 });

  const site = (process.env.VITE_PUBLIC_SITE_URL || process.env.URL || '').replace(/\/$/, '');
  const headers = { apikey: ANON, authorization: auth, 'content-type': 'application/json' };

  const q = `${SUPA}/rest/v1/guests?select=id,full_name,salutation,display_name,email,invitations(token),weddings(published_config,draft_config)&id=in.(${ids.join(',')})`;
  const gr = await fetch(q, { headers });
  if (gr.status === 401) return Response.json({ error: 'Phiên đăng nhập hết hạn' }, { status: 401 });
  if (!gr.ok) return Response.json({ error: 'Không đọc được danh sách khách' }, { status: 500 });
  const guests = (await gr.json()) as GuestRec[];

  let sent = 0;
  let failed = 0;
  const sentIds: string[] = [];
  for (const g of guests) {
    if (!g.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g.email)) {
      failed++;
      continue;
    }
    const inv = Array.isArray(g.invitations) ? g.invitations[0] : g.invitations;
    const cfg = g.weddings?.published_config || g.weddings?.draft_config || {};
    const bride = cfg.couple?.bride || '';
    const groom = cfg.couple?.groom || '';
    const date = String(cfg.couple?.date || '').split('-').reverse().join('.');
    const guestName = g.display_name || [g.salutation, g.full_name].filter(Boolean).join(' ');
    const link = inv?.token && site ? `${site}/invite/${inv.token}` : site;
    const tpl: string = cfg.inviteMessage || 'Thân gửi {guest},\n\nTrân trọng kính mời {guest} đến chung vui cùng {bride} & {groom} ngày {date}.\n\n{link}';
    const text = tpl.replace(/\{guest\}/g, guestName).replace(/\{bride\}/g, bride).replace(/\{groom\}/g, groom).replace(/\{date\}/g, date).replace(/\{link\}/g, link);
    const linkHtml = `<a href="${esc(link)}" style="color:#B9727F">${esc(link)}</a>`;
    const paragraphs = text
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => '<p style="margin:0 0 10px">' + esc(l).split(esc(link)).join(linkHtml) + '</p>')
      .join('');
    const button =
      '<p style="margin-top:28px;text-align:center"><a href="' +
      esc(link) +
      '" style="display:inline-block;background:#B9727F;color:#fff;padding:12px 28px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;font-size:14px">Mở thiệp mời</a></p>';
    const html =
      '<div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;padding:32px 24px;color:#514944;background:#FFFCF8;line-height:1.7">' +
      paragraphs +
      button +
      '</div>';
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${RESEND}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: FROM, to: [g.email], subject: `Thiệp mời cưới ${bride} & ${groom}`, text, html }),
      });
      if (r.ok) {
        sent++;
        sentIds.push(g.id);
      } else failed++;
    } catch {
      failed++;
    }
  }

  if (sentIds.length) {
    await fetch(`${SUPA}/rest/v1/invitations?guest_id=in.(${sentIds.join(',')})&send_status=eq.not_sent`, {
      method: 'PATCH',
      headers: { ...headers, prefer: 'return=minimal' },
      body: JSON.stringify({ send_status: 'sent', channel: 'email', sent_at: new Date().toISOString() }),
    }).catch(() => undefined);
  }

  return Response.json({ sent, failed });
};
