import { useCallback, useEffect, useState } from 'react';
import { deleteWishes, listWishes, setWishStatus, type WishRow } from '../../lib/api';
import { exportCsv } from '../../lib/exporters';
import { supabase } from '../../lib/supabase';
import { useEditor } from '../EditorContext';
import { Toggle } from '../fields';

const STATUS = { pending: 'Chờ duyệt', approved: 'Đang hiển thị', hidden: 'Đã ẩn' } as const;

export function WishesPage() {
  const { wedding, toast, config, update } = useEditor();
  const [rows, setRows] = useState<WishRow[]>([]);
  const [filter, setFilter] = useState<'all' | WishRow['status']>('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      setRows(await listWishes(wedding.id));
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  }, [wedding.id, toast]);

  useEffect(() => {
    void load();
    const ch = supabase
      ?.channel('wishes-admin')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'wedding_wishes', filter: `wedding_id=eq.${wedding.id}` }, () => void load())
      .subscribe();
    return () => {
      if (ch) void supabase?.removeChannel(ch);
    };
  }, [load, wedding.id]);

  const shown = rows.filter((r) => (filter === 'all' || r.status === filter) && (!q || `${r.name} ${r.message}`.toLowerCase().includes(q.toLowerCase())));
  const act = async (ids: string[], status: WishRow['status']) => {
    try {
      await setWishStatus(ids, status);
      setRows((rs) => rs.map((r) => (ids.includes(r.id) ? { ...r, status } : r)));
      setSel([]);
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };
  const counts = { pending: rows.filter((r) => r.status === 'pending').length, approved: rows.filter((r) => r.status === 'approved').length, hidden: rows.filter((r) => r.status === 'hidden').length };

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold text-stone-800">Lời chúc ({rows.length})</h1>
        <button
          className="ed-btn"
          onClick={() =>
            exportCsv(
              'loi-chuc.csv',
              shown.map((r) => ({ 'Người gửi': r.name, 'Lời chúc': r.message, 'Trạng thái': STATUS[r.status], 'Thời gian': new Date(r.created_at).toLocaleString('vi-VN') })),
            )
          }
        >
          Xuất CSV
        </button>
      </div>
      <div className="mb-4 rounded-2xl border border-stone-200 bg-white p-4">
        <Toggle label="Duyệt lời chúc trước khi công khai" checked={config.wishes.moderation} onChange={(v) => update((c) => void (c.wishes.moderation = v))} />
        <p className="text-[11px] text-stone-400">Thay đổi này có hiệu lực sau khi bạn bấm “Xuất bản”.</p>
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input className="ed-input !w-60" placeholder="Tìm kiếm…" value={q} onChange={(e) => setQ(e.target.value)} />
        {(['all', 'pending', 'approved', 'hidden'] as const).map((k) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1 text-[12px] ${filter === k ? 'bg-stone-800 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200'}`}>
            {k === 'all' ? 'Tất cả' : `${STATUS[k]} (${counts[k]})`}
          </button>
        ))}
        {sel.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl bg-stone-800 px-3 py-1 text-[12px] text-white">
            {sel.length} đã chọn
            <button className="underline" onClick={() => act(sel, 'approved')}>
              Duyệt
            </button>
            <button className="underline" onClick={() => act(sel, 'hidden')}>
              Ẩn
            </button>
            <button
              className="text-rose-300 underline"
              onClick={async () => {
                if (!confirm(`Xóa vĩnh viễn ${sel.length} lời chúc?`)) return;
                await deleteWishes(sel).catch((e) => toast(e.message, 'error'));
                setRows((r) => r.filter((x) => !sel.includes(x.id)));
                setSel([]);
              }}
            >
              Xóa
            </button>
          </div>
        )}
      </div>
      <div className="space-y-2">
        {!shown.length && <p className="rounded-2xl bg-white p-8 text-center text-sm text-stone-400">Chưa có lời chúc.</p>}
        {shown.map((r) => (
          <div key={r.id} className="flex gap-3 rounded-2xl border border-stone-200 bg-white p-4">
            <input type="checkbox" className="mt-1" checked={sel.includes(r.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, r.id] : s.filter((x) => x !== r.id)))} aria-label="Chọn" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-[14px] text-stone-800">{r.name}</b>
                <span className={`rounded-full px-2 py-0.5 text-[10px] ${r.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : r.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-stone-100 text-stone-500'}`}>{STATUS[r.status]}</span>
                <span className="text-[11px] text-stone-400">{new Date(r.created_at).toLocaleString('vi-VN')}</span>
              </div>
              <p className="mt-1 text-[14px] whitespace-pre-line text-stone-600">{r.message}</p>
            </div>
            <div className="flex shrink-0 flex-col gap-1">
              {r.status !== 'approved' && (
                <button className="ed-btn !px-2 !py-1 !text-[12px]" onClick={() => act([r.id], 'approved')}>
                  Duyệt
                </button>
              )}
              {r.status !== 'hidden' && (
                <button className="ed-btn !px-2 !py-1 !text-[12px]" onClick={() => act([r.id], 'hidden')}>
                  Ẩn
                </button>
              )}
              <button
                className="ed-btn ed-btn-danger !px-2 !py-1 !text-[12px]"
                onClick={async () => {
                  if (!confirm('Xóa lời chúc này?')) return;
                  await deleteWishes([r.id]).catch((e) => toast(e.message, 'error'));
                  setRows((x) => x.filter((y) => y.id !== r.id));
                }}
              >
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
