import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { deleteGuests, insertGuests, listGuests, markInvitationSent, regenerateToken, upsertGuest, type GuestInput, type GuestRow } from '../../lib/api';
import { exportCsv, exportXlsx, pick, readSpreadsheet } from '../../lib/exporters';
import { siteOrigin, supabase } from '../../lib/supabase';
import { copyText } from '../../invitation/sections/Gift';
import { useEditor } from '../EditorContext';
import { formatDateVi } from '../../lib/time';

const EMPTY: GuestInput = { full_name: '', salutation: '', display_name: '', group_name: '', invited_count: 1, phone: '', email: '', note: '' };
const SEND_LABEL = { not_sent: 'Chưa gửi', sent: 'Đã gửi', opened: 'Đã mở' } as const;

export function guestLink(token?: string) {
  return token ? `${siteOrigin()}/invite/${token}` : '';
}

function displayOf(g: Pick<GuestRow, 'display_name' | 'salutation' | 'full_name'>) {
  return g.display_name || [g.salutation, g.full_name].filter(Boolean).join(' ');
}

function GuestForm({ initial, onSave, onCancel }: { initial: GuestInput; onSave: (g: GuestInput) => Promise<void>; onCancel: () => void }) {
  const [g, setG] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<GuestInput>) => setG((x) => ({ ...x, ...p }));
  const suggestion = [g.salutation, g.full_name].filter(Boolean).join(' ');
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!g.full_name.trim()) return;
        setBusy(true);
        try {
          await onSave({ ...g, full_name: g.full_name.trim(), display_name: g.display_name.trim(), invited_count: Math.max(1, Math.min(50, g.invited_count || 1)) });
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="ed-label">Họ và tên *</label>
          <input className="ed-input" value={g.full_name} onChange={(e) => set({ full_name: e.target.value })} required maxLength={120} />
        </div>
        <div>
          <label className="ed-label">Cách xưng hô</label>
          <input className="ed-input" list="salutations" value={g.salutation} onChange={(e) => set({ salutation: e.target.value })} placeholder="anh, chị, cô, chú, gia đình anh…" maxLength={60} />
          <datalist id="salutations">
            {['anh', 'chị', 'em', 'bạn', 'cô', 'chú', 'bác', 'ông', 'bà', 'gia đình anh', 'gia đình chị', 'vợ chồng anh', 'anh chị'].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="sm:col-span-2">
          <label className="ed-label">Tên hiển thị trên thiệp</label>
          <input className="ed-input" value={g.display_name} onChange={(e) => set({ display_name: e.target.value })} placeholder={suggestion || 'VD: chị Phương Anh · gia đình anh Minh & chị Lan'} maxLength={160} />
          <p className="mt-1 text-[11px] text-stone-400">Để trống sẽ dùng: “{suggestion || '…'}”</p>
        </div>
        <div>
          <label className="ed-label">Nhóm khách mời</label>
          <input className="ed-input" list="groups" value={g.group_name} onChange={(e) => set({ group_name: e.target.value })} placeholder="Nhà trai, Nhà gái, Bạn bè, Đồng nghiệp…" maxLength={60} />
        </div>
        <div>
          <label className="ed-label">Số lượng người được mời</label>
          <input className="ed-input" type="number" min={1} max={50} value={g.invited_count} onChange={(e) => set({ invited_count: Number(e.target.value) })} />
        </div>
        <div>
          <label className="ed-label">Số điện thoại</label>
          <input className="ed-input" inputMode="tel" value={g.phone} onChange={(e) => set({ phone: e.target.value })} maxLength={30} />
        </div>
        <div>
          <label className="ed-label">Email (tùy chọn)</label>
          <input className="ed-input" type="email" value={g.email} onChange={(e) => set({ email: e.target.value })} maxLength={160} />
        </div>
        <div className="sm:col-span-2">
          <label className="ed-label">Ghi chú nội bộ</label>
          <input className="ed-input" value={g.note} onChange={(e) => set({ note: e.target.value })} maxLength={500} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="ed-btn" onClick={onCancel}>
          Hủy
        </button>
        <button className="ed-btn ed-btn-primary" disabled={busy}>
          {busy ? 'Đang lưu…' : 'Lưu khách mời'}
        </button>
      </div>
    </form>
  );
}

function fillMessage(tpl: string, g: GuestRow, cfg: { bride: string; groom: string; date: string }) {
  return tpl
    .replace(/\{guest\}/g, displayOf(g))
    .replace(/\{link\}/g, guestLink(g.invitations?.token))
    .replace(/\{bride\}/g, cfg.bride)
    .replace(/\{groom\}/g, cfg.groom)
    .replace(/\{date\}/g, formatDateVi(cfg.date));
}

export function GuestsPage() {
  const { wedding, config, update, toast } = useEditor();
  const [rows, setRows] = useState<GuestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [status, setStatus] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [editing, setEditing] = useState<{ id?: string; data: GuestInput } | null>(null);
  const [shareFor, setShareFor] = useState<GuestRow | null>(null);
  const [emailReady, setEmailReady] = useState<boolean | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await listGuests(wedding.id));
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [wedding.id, toast]);

  useEffect(() => {
    void load();
    fetch('/.netlify/functions/send-invite')
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((j) => setEmailReady(!!j.configured))
      .catch(() => setEmailReady(false));
  }, [load]);

  const groups = useMemo(() => [...new Set(rows.map((r) => r.group_name).filter(Boolean))], [rows]);
  const rsvpOf = (g: GuestRow) => g.rsvp_responses?.[0];
  const filtered = rows.filter((g) => {
    const text = `${g.full_name} ${g.display_name} ${g.phone} ${g.email} ${g.group_name}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (group && g.group_name !== group) return false;
    const r = rsvpOf(g);
    if (status === 'yes' && !(r && r.attending)) return false;
    if (status === 'no' && !(r && !r.attending)) return false;
    if (status === 'none' && r) return false;
    if (status === 'not_sent' && g.invitations?.send_status !== 'not_sent') return false;
    return true;
  });

  const exportRows = () =>
    filtered.map((g) => ({
      'Họ và tên': g.full_name,
      'Cách xưng hô': g.salutation,
      'Tên hiển thị': displayOf(g),
      Nhóm: g.group_name,
      'Số người được mời': g.invited_count,
      'Số điện thoại': g.phone,
      Email: g.email,
      'Trạng thái gửi': SEND_LABEL[g.invitations?.send_status || 'not_sent'],
      RSVP: rsvpOf(g) ? (rsvpOf(g)!.attending ? 'Tham dự' : 'Không tham dự') : 'Chưa phản hồi',
      'Link thiệp': guestLink(g.invitations?.token),
      'Ghi chú': g.note,
    }));

  const onImport = async (file: File) => {
    try {
      const data = await readSpreadsheet(file);
      const items: GuestInput[] = data
        .map((r) => ({
          full_name: pick(r, ['Họ và tên', 'Họ tên', 'Tên', 'Tên khách', 'full_name', 'name']).slice(0, 120),
          salutation: pick(r, ['Cách xưng hô', 'Xưng hô', 'salutation']).slice(0, 60),
          display_name: pick(r, ['Tên hiển thị', 'Tên trên thiệp', 'display_name']).slice(0, 160),
          group_name: pick(r, ['Nhóm', 'Nhóm khách mời', 'group']).slice(0, 60),
          invited_count: Math.max(1, Math.min(50, parseInt(pick(r, ['Số lượng', 'Số người', 'Số người được mời', 'invited_count']) || '1', 10) || 1)),
          phone: pick(r, ['Số điện thoại', 'SĐT', 'SDT', 'Điện thoại', 'phone']).slice(0, 30),
          email: pick(r, ['Email', 'E-mail']).slice(0, 160),
          note: pick(r, ['Ghi chú', 'note']).slice(0, 500),
        }))
        .filter((g) => g.full_name);
      if (!items.length) return toast('Không tìm thấy cột “Họ và tên” hoặc file trống.', 'error');
      if (!confirm(`Nhập ${items.length} khách mời từ “${file.name}”?`)) return;
      await insertGuests(wedding.id, items);
      toast(`Đã nhập ${items.length} khách mời`);
      await load();
    } catch (e) {
      toast('Nhập file thất bại: ' + (e as Error).message, 'error');
    }
  };

  const sendEmails = async (ids: string[]) => {
    const targets = rows.filter((r) => ids.includes(r.id) && r.email);
    if (!targets.length) return toast('Các khách đã chọn chưa có email.', 'error');
    if (!confirm(`Gửi email mời tới ${targets.length} khách? (Thao tác này gửi thật.)`)) return;
    const { data } = await supabase!.auth.getSession();
    const res = await fetch('/.netlify/functions/send-invite', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` },
      body: JSON.stringify({ guestIds: targets.map((t) => t.id), origin: siteOrigin() }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return toast(j.error || 'Gửi email thất bại', 'error');
    toast(`Đã gửi ${j.sent} email${j.failed ? `, lỗi ${j.failed}` : ''}`);
    void load();
  };

  const coupleCfg = { bride: config.couple.bride, groom: config.couple.groom, date: config.couple.date };

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold text-stone-800">Khách mời ({rows.length})</h1>
        <button className="ed-btn ed-btn-primary" onClick={() => setEditing({ data: { ...EMPTY } })}>
          ＋ Thêm khách
        </button>
        <button className="ed-btn" onClick={() => fileRef.current?.click()}>
          Nhập Excel/CSV
        </button>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImport(f); e.target.value = ''; }} />
        <button
          className="ed-btn"
          onClick={() =>
            exportCsv('mau-danh-sach-khach.csv', [
              { 'Họ và tên': 'Nguyễn Phương Anh (ví dụ)', 'Cách xưng hô': 'chị', 'Tên hiển thị': 'chị Phương Anh', Nhóm: 'Bạn bè', 'Số người được mời': 2, 'Số điện thoại': '', Email: '', 'Ghi chú': '' },
              { 'Họ và tên': 'Trần Minh (ví dụ)', 'Cách xưng hô': 'gia đình anh', 'Tên hiển thị': 'gia đình anh Minh & chị Lan', Nhóm: 'Nhà trai', 'Số người được mời': 3, 'Số điện thoại': '', Email: '', 'Ghi chú': '' },
            ])
          }
        >
          Tải file mẫu
        </button>
        <button className="ed-btn" onClick={() => exportCsv('khach-moi.csv', exportRows())}>
          Xuất CSV
        </button>
        <button className="ed-btn" onClick={() => exportXlsx('khach-moi.xlsx', exportRows(), 'Khách mời')}>
          Xuất Excel
        </button>
      </div>

      <details className="mb-4 rounded-2xl border border-stone-200 bg-white p-4">
        <summary className="cursor-pointer text-[13px] font-medium text-stone-700">Mẫu tin nhắn mời cưới</summary>
        <textarea className="ed-input mt-3" rows={6} value={config.inviteMessage} onChange={(e) => update((c) => void (c.inviteMessage = e.target.value), 'invite-msg')} />
        <p className="mt-1 text-[11px] text-stone-400">Biến: {'{guest}'} {'{link}'} {'{bride}'} {'{groom}'} {'{date}'} · Lưu cùng bản nháp.</p>
      </details>

      <div className="mb-3 flex flex-wrap gap-2">
        <input className="ed-input !w-60" placeholder="Tìm tên, SĐT, email…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="ed-input !w-auto" value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="">Tất cả nhóm</option>
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <select className="ed-input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Mọi trạng thái</option>
          <option value="yes">Tham dự</option>
          <option value="no">Không tham dự</option>
          <option value="none">Chưa phản hồi</option>
          <option value="not_sent">Chưa gửi thiệp</option>
        </select>
        {sel.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-stone-800 px-3 py-1 text-[12px] text-white">
            Đã chọn {sel.length}
            <button className="underline" onClick={async () => { await markInvitationSent(sel, 'manual'); toast('Đã đánh dấu đã gửi'); void load(); }}>
              Đánh dấu đã gửi
            </button>
            <button
              className="underline"
              onClick={async () => {
                const text = rows.filter((r) => sel.includes(r.id)).map((r) => `${displayOf(r)}: ${guestLink(r.invitations?.token)}`).join('\n');
                if (await copyText(text)) toast('Đã sao chép danh sách link');
              }}
            >
              Sao chép link
            </button>
            {emailReady && (
              <button className="underline" onClick={() => void sendEmails(sel)}>
                Gửi email
              </button>
            )}
            <button
              className="text-rose-300 underline"
              onClick={async () => {
                if (!confirm(`Xóa ${sel.length} khách mời? Phản hồi RSVP của họ vẫn được giữ nhưng không còn liên kết.`)) return;
                await deleteGuests(sel).catch((e) => toast(e.message, 'error'));
                setSel([]);
                void load();
              }}
            >
              Xóa
            </button>
          </div>
        )}
      </div>
      {emailReady === false && (
        <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-[12px] text-amber-700">
          Gửi email tự động: <b>chưa kết nối</b> dịch vụ email (thiếu RESEND_API_KEY/EMAIL_FROM trên Netlify). Bạn vẫn có thể sao chép link và chia sẻ thủ công.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        <table className="w-full min-w-[860px] text-left text-[13px]">
          <thead className="bg-stone-50 text-[11px] tracking-wide text-stone-500 uppercase">
            <tr>
              <th className="w-8 p-3">
                <input type="checkbox" checked={sel.length > 0 && sel.length === filtered.length} onChange={(e) => setSel(e.target.checked ? filtered.map((g) => g.id) : [])} aria-label="Chọn tất cả" />
              </th>
              <th className="p-3">Khách mời</th>
              <th className="p-3">Nhóm</th>
              <th className="p-3 text-center">Số người</th>
              <th className="p-3">Liên hệ</th>
              <th className="p-3">Gửi thiệp</th>
              <th className="p-3">RSVP</th>
              <th className="p-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={8} className="p-6 text-center text-stone-400">
                  Đang tải…
                </td>
              </tr>
            )}
            {!loading && !filtered.length && (
              <tr>
                <td colSpan={8} className="p-8 text-center text-stone-400">
                  Chưa có khách mời phù hợp.
                </td>
              </tr>
            )}
            {filtered.map((g) => {
              const r = rsvpOf(g);
              const st = g.invitations?.send_status || 'not_sent';
              return (
                <tr key={g.id} className="border-t border-stone-100 align-top">
                  <td className="p-3">
                    <input type="checkbox" checked={sel.includes(g.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, g.id] : s.filter((x) => x !== g.id)))} aria-label={`Chọn ${g.full_name}`} />
                  </td>
                  <td className="p-3">
                    <div className="font-medium text-stone-800">{g.full_name}</div>
                    <div className="text-[12px] text-stone-500">Trên thiệp: “{displayOf(g)}”</div>
                  </td>
                  <td className="p-3">{g.group_name || <span className="text-stone-300">—</span>}</td>
                  <td className="p-3 text-center">{g.invited_count}</td>
                  <td className="p-3 text-[12px]">
                    {g.phone}
                    {g.email && <div className="text-stone-500">{g.email}</div>}
                  </td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] ${st === 'opened' ? 'bg-emerald-50 text-emerald-700' : st === 'sent' ? 'bg-sky-50 text-sky-700' : 'bg-stone-100 text-stone-500'}`}>
                      {SEND_LABEL[st]}
                      {g.invitations?.open_count ? ` · ${g.invitations.open_count} lượt` : ''}
                    </span>
                  </td>
                  <td className="p-3">
                    {r ? (
                      <span className={`rounded-full px-2 py-0.5 text-[11px] ${r.attending ? 'bg-rose-50 text-rose-700' : 'bg-stone-100 text-stone-600'}`}>
                        {r.attending ? `Tham dự · ${1 + r.companions} người` : 'Không tham dự'}
                      </span>
                    ) : (
                      <span className="text-[11px] text-stone-400">Chưa phản hồi</span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <button
                        className="ed-btn !px-2 !py-1 !text-[12px]"
                        onClick={async () => {
                          if (await copyText(guestLink(g.invitations?.token))) toast('Đã sao chép link cá nhân hóa');
                        }}
                      >
                        Link
                      </button>
                      <button className="ed-btn !px-2 !py-1 !text-[12px]" onClick={() => setShareFor(g)}>
                        Gửi
                      </button>
                      <button className="ed-btn !px-2 !py-1 !text-[12px]" onClick={() => setEditing({ id: g.id, data: { full_name: g.full_name, salutation: g.salutation, display_name: g.display_name, group_name: g.group_name, invited_count: g.invited_count, phone: g.phone, email: g.email, note: g.note } })}>
                        Sửa
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <datalist id="groups">
        {groups.map((g) => (
          <option key={g} value={g} />
        ))}
      </datalist>

      {editing && (
        <Modal title={editing.id ? 'Sửa khách mời' : 'Thêm khách mời'} onClose={() => setEditing(null)}>
          <GuestForm
            initial={editing.data}
            onCancel={() => setEditing(null)}
            onSave={async (data) => {
              try {
                await upsertGuest(wedding.id, data, editing.id);
                toast(editing.id ? 'Đã cập nhật' : 'Đã thêm khách mời – link riêng đã được tạo');
                setEditing(null);
                void load();
              } catch (e) {
                toast((e as Error).message, 'error');
              }
            }}
          />
          {editing.id && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
              <button
                className="ed-btn"
                onClick={async () => {
                  if (!confirm('Tạo link mới? Link cũ sẽ không còn dùng được.')) return;
                  await regenerateToken(editing.id!).catch((e) => toast(e.message, 'error'));
                  toast('Đã tạo link mới');
                  void load();
                }}
              >
                Tạo lại link
              </button>
              <button
                className="ed-btn ed-btn-danger"
                onClick={async () => {
                  if (!confirm('Xóa khách mời này?')) return;
                  await deleteGuests([editing.id!]).catch((e) => toast(e.message, 'error'));
                  setEditing(null);
                  void load();
                }}
              >
                Xóa khách mời
              </button>
            </div>
          )}
        </Modal>
      )}

      {shareFor && (
        <Modal title={`Gửi thiệp cho ${displayOf(shareFor)}`} onClose={() => setShareFor(null)}>
          <ShareBox
            guest={shareFor}
            message={fillMessage(config.inviteMessage, shareFor, coupleCfg)}
            emailReady={!!emailReady}
            onSent={async (channel) => {
              await markInvitationSent([shareFor.id], channel).catch(() => undefined);
              void load();
            }}
            onEmail={() => void sendEmails([shareFor.id])}
          />
        </Modal>
      )}
    </div>
  );
}

function ShareBox({ guest, message, emailReady, onSent, onEmail }: { guest: GuestRow; message: string; emailReady: boolean; onSent: (channel: string) => void; onEmail: () => void }) {
  const { toast } = useEditor();
  const [msg, setMsg] = useState(message);
  const link = guestLink(guest.invitations?.token);
  const phone = guest.phone.replace(/[^\d]/g, '');
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;
  return (
    <div className="space-y-3">
      <div>
        <label className="ed-label">Link cá nhân hóa</label>
        <div className="flex gap-2">
          <input className="ed-input font-mono !text-[12px]" readOnly value={link} onFocus={(e) => e.target.select()} />
          <a className="ed-btn" href={link} target="_blank" rel="noopener">
            Mở
          </a>
        </div>
      </div>
      <div>
        <label className="ed-label">Nội dung tin nhắn</label>
        <textarea className="ed-input" rows={7} value={msg} onChange={(e) => setMsg(e.target.value)} />
      </div>
      <p className="text-[11px] text-stone-400">Hệ thống không tự gửi tin. Mỗi nút dưới đây chỉ mở ứng dụng để bạn tự xác nhận gửi.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <button
          className="ed-btn"
          onClick={async () => {
            if (await copyText(msg)) {
              toast('Đã sao chép tin nhắn');
              onSent('copy');
            }
          }}
        >
          Sao chép tin nhắn
        </button>
        {canShare && (
          <button
            className="ed-btn"
            onClick={async () => {
              try {
                await navigator.share({ text: msg });
                onSent('share');
              } catch {
                /* người dùng hủy */
              }
            }}
          >
            Chia sẻ (Zalo, Messenger…)
          </button>
        )}
        <button
          className="ed-btn"
          disabled={!phone}
          title={phone ? '' : 'Khách chưa có số điện thoại'}
          onClick={async () => {
            await copyText(msg);
            toast('Đã sao chép tin nhắn – dán vào Zalo');
            window.open(`https://zalo.me/${phone}`, '_blank', 'noopener');
            onSent('zalo');
          }}
        >
          Mở Zalo (đã chép tin nhắn)
        </button>
        <button
          className="ed-btn"
          onClick={async () => {
            await copyText(msg);
            toast('Đã sao chép tin nhắn – dán vào Messenger');
            window.open('https://www.messenger.com/', '_blank', 'noopener');
            onSent('messenger');
          }}
        >
          Mở Messenger (đã chép tin nhắn)
        </button>
        <a
          className={`ed-btn ${guest.email ? '' : 'pointer-events-none opacity-50'}`}
          href={guest.email ? `mailto:${guest.email}?subject=${encodeURIComponent('Thiệp mời cưới')}&body=${encodeURIComponent(msg)}` : undefined}
          onClick={() => onSent('email')}
        >
          Soạn email
        </a>
        {emailReady && guest.email && (
          <button className="ed-btn" onClick={onEmail}>
            Gửi email tự động
          </button>
        )}
      </div>
    </div>
  );
}

export function Modal({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/30 sm:items-center sm:p-6" onClick={onClose}>
      <div className={`ed-scroll max-h-[90svh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-stone-800">{title}</h2>
          <button className="rounded-full px-2 py-1 text-stone-400 hover:bg-stone-100" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
