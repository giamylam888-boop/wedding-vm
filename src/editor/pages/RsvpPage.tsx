import { useCallback, useEffect, useState } from 'react';
import { deleteRsvp, fetchRsvpStats, listGuests, listRsvps, type GuestRow, type RsvpRow, type RsvpStats } from '../../lib/api';
import { exportCsv, exportXlsx } from '../../lib/exporters';
import { supabase } from '../../lib/supabase';
import { useEditor } from '../EditorContext';

function Stat({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${accent ? 'border-rose-200 bg-rose-50/60' : 'border-stone-200 bg-white'}`}>
      <div className="text-[11px] tracking-wide text-stone-500 uppercase">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-stone-800">{value}</div>
    </div>
  );
}

export function RsvpPage() {
  const { wedding, toast } = useEditor();
  const [stats, setStats] = useState<RsvpStats | null>(null);
  const [rows, setRows] = useState<RsvpRow[]>([]);
  const [pending, setPending] = useState<GuestRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'yes' | 'no' | 'veg' | 'none'>('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, r, g] = await Promise.all([fetchRsvpStats(wedding.id), listRsvps(wedding.id), listGuests(wedding.id)]);
      setStats(s);
      setRows(r);
      setPending(g.filter((x) => !x.rsvp_responses?.length));
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [wedding.id, toast]);

  useEffect(() => {
    void load();
    // cập nhật thời gian thực khi có RSVP mới
    const ch = supabase
      ?.channel('rsvp-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rsvp_responses', filter: `wedding_id=eq.${wedding.id}` }, () => void load())
      .subscribe();
    return () => {
      if (ch) void supabase?.removeChannel(ch);
    };
  }, [load, wedding.id]);

  const shown = rows.filter((r) => {
    if (q && !`${r.name} ${r.phone} ${r.note} ${r.guests?.group_name || ''}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (filter === 'yes') return r.attending;
    if (filter === 'no') return !r.attending;
    if (filter === 'veg') return r.vegetarian > 0;
    return true;
  });

  const exportData = () =>
    filter === 'none'
      ? pending.map((g) => ({ 'Họ và tên': g.full_name, Nhóm: g.group_name, 'Số điện thoại': g.phone, 'Số người được mời': g.invited_count }))
      : shown.map((r) => ({
          'Họ và tên': r.name,
          'Khách trong danh sách': r.guests?.full_name || '(link chung)',
          Nhóm: r.guests?.group_name || '',
          'Số điện thoại': r.phone,
          'Tham dự': r.attending ? 'Có' : 'Không',
          'Người đi cùng': r.companions,
          'Tổng người': r.attending ? 1 + r.companions : 0,
          'Trẻ em': r.children,
          'Suất chay': r.vegetarian,
          'Ghi chú': r.note,
          'Cập nhật': new Date(r.updated_at).toLocaleString('vi-VN'),
        }));

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold text-stone-800">Xác nhận tham dự</h1>
        <button className="ed-btn" onClick={() => void load()}>
          ↻ Làm mới
        </button>
        <button className="ed-btn" onClick={() => exportCsv('rsvp.csv', exportData())}>
          Xuất CSV
        </button>
        <button className="ed-btn" onClick={() => exportXlsx('rsvp.xlsx', exportData(), 'RSVP')}>
          Xuất Excel
        </button>
      </div>
      {stats && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Tổng khách được mời" value={`${stats.guests} · ${stats.invited_people} người`} />
          <Stat label="Đã xác nhận" value={stats.responses} />
          <Stat label="Tham dự" value={stats.attending} accent />
          <Stat label="Không tham dự" value={stats.declined} />
          <Stat label="Chưa phản hồi" value={stats.no_response} />
          <Stat label="Tổng người dự kiến" value={stats.expected_people} accent />
          <Stat label="Trẻ em" value={stats.children} />
          <Stat label="Suất ăn chay" value={stats.vegetarian} />
        </div>
      )}
      <div className="mb-3 flex flex-wrap gap-2">
        <input className="ed-input !w-60" placeholder="Tìm tên, SĐT, ghi chú…" value={q} onChange={(e) => setQ(e.target.value)} />
        {(
          [
            ['all', 'Tất cả'],
            ['yes', 'Tham dự'],
            ['no', 'Không tham dự'],
            ['veg', 'Có suất chay'],
            ['none', 'Chưa phản hồi'],
          ] as const
        ).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1 text-[12px] ${filter === k ? 'bg-stone-800 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200'}`}>
            {l}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
        {filter === 'none' ? (
          <table className="w-full min-w-[600px] text-left text-[13px]">
            <thead className="bg-stone-50 text-[11px] text-stone-500 uppercase">
              <tr>
                <th className="p-3">Khách mời</th>
                <th className="p-3">Nhóm</th>
                <th className="p-3">SĐT</th>
                <th className="p-3">Số người được mời</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((g) => (
                <tr key={g.id} className="border-t border-stone-100">
                  <td className="p-3">{g.full_name}</td>
                  <td className="p-3">{g.group_name}</td>
                  <td className="p-3">{g.phone}</td>
                  <td className="p-3">{g.invited_count}</td>
                </tr>
              ))}
              {!pending.length && (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-stone-400">
                    Tất cả khách trong danh sách đã phản hồi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead className="bg-stone-50 text-[11px] text-stone-500 uppercase">
              <tr>
                <th className="p-3">Khách</th>
                <th className="p-3">Tham dự</th>
                <th className="p-3 text-center">Đi cùng</th>
                <th className="p-3 text-center">Trẻ em</th>
                <th className="p-3 text-center">Chay</th>
                <th className="p-3">Ghi chú</th>
                <th className="p-3">Cập nhật</th>
                <th className="p-3" />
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
              {!loading && !shown.length && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-stone-400">
                    Chưa có phản hồi.
                  </td>
                </tr>
              )}
              {shown.map((r) => (
                <tr key={r.id} className="border-t border-stone-100 align-top">
                  <td className="p-3">
                    <div className="font-medium text-stone-800">{r.name}</div>
                    <div className="text-[11px] text-stone-500">
                      {r.guests ? `${r.guests.full_name}${r.guests.group_name ? ' · ' + r.guests.group_name : ''}` : 'Link chung'}
                      {r.phone ? ` · ${r.phone}` : ''}
                    </div>
                  </td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] ${r.attending ? 'bg-rose-50 text-rose-700' : 'bg-stone-100 text-stone-600'}`}>{r.attending ? 'Tham dự' : 'Không'}</span>
                  </td>
                  <td className="p-3 text-center">{r.companions}</td>
                  <td className="p-3 text-center">{r.children}</td>
                  <td className="p-3 text-center">{r.vegetarian}</td>
                  <td className="max-w-[260px] p-3 text-[12px] whitespace-pre-line text-stone-600">{r.note}</td>
                  <td className="p-3 text-[11px] text-stone-500">{new Date(r.updated_at).toLocaleString('vi-VN')}</td>
                  <td className="p-3">
                    <button
                      className="text-[12px] text-rose-400"
                      onClick={async () => {
                        if (!confirm(`Xóa phản hồi của ${r.name}?`)) return;
                        await deleteRsvp(r.id).catch((e) => toast(e.message, 'error'));
                        void load();
                      }}
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
