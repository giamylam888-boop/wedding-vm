import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { deleteVersion, getVersionConfig, listGuests, listRsvps, listVersions, listWishes, insertGuests, saveSnapshot, type VersionRow } from '../../lib/api';
import { audioSupport, probeAudioFile } from '../../lib/audio';
import { download } from '../../lib/exporters';
import { normalizeConfig } from '../../config/defaults';
import { siteOrigin, WEDDING_SLUG } from '../../lib/supabase';
import { useEditor } from '../EditorContext';
import { Field, Num, Text, Toggle } from '../fields';

function Card({ title, children, desc }: { title: string; children: ReactNode; desc?: string }) {
  return (
    <section className="mb-5 rounded-2xl border border-stone-200 bg-white p-5">
      <h2 className="text-[15px] font-semibold text-stone-800">{title}</h2>
      {desc && <p className="mb-3 mt-1 text-[12px] text-stone-500">{desc}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function MusicSettings() {
  const { config, update, pickMedia, wedding } = useEditor();
  const m = config.music;
  const [probe, setProbe] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const support = m.url ? audioSupport(m.url) : null;
  return (
    <Card title="Nhạc nền" desc="Nhạc bắt đầu phát ngay khi khách chạm mở phong thư (đáp ứng chính sách autoplay của Safari/Chrome). Ưu tiên M4A (AAC).">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          className="ed-btn ed-btn-primary"
          onClick={async () => {
            const r = await pickMedia({ kind: 'audio', accept: 'audio' });
            if (r?.[0]) update((c) => void ((c.music.url = r[0].url), (c.music.name = r[0].name)));
          }}
        >
          {m.url ? 'Đổi file nhạc' : 'Chọn / tải nhạc (M4A, MP3, WAV, AAC)'}
        </button>
        {m.url && (
          <button className="ed-btn ed-btn-danger" onClick={() => update((c) => void ((c.music.url = ''), (c.music.name = '')))}>
            Gỡ nhạc
          </button>
        )}
      </div>
      {m.url && (
        <>
          <p className="mb-2 text-[13px] text-stone-600">♫ {m.name || m.url.split('/').pop()}</p>
          <audio controls src={m.url} className="mb-2 w-full" preload="metadata" />
          <p className={`mb-3 text-[12px] ${support?.level ? 'text-emerald-600' : 'text-rose-500'}`}>
            Trình duyệt hiện tại: {support?.level === 'probably' ? 'hỗ trợ tốt' : support?.level === 'maybe' ? 'có thể phát' : 'KHÔNG hỗ trợ'} ({support?.type})
          </p>
        </>
      )}
      <Toggle label="Bật nhạc nền" checked={m.enabled} onChange={(v) => update((c) => void (c.music.enabled = v))} />
      <Toggle label="Tự động lặp lại" checked={m.loop} onChange={(v) => update((c) => void (c.music.loop = v))} />
      <Toggle label="Hiện nút bật/tắt nhạc nổi" checked={m.showButton} onChange={(v) => update((c) => void (c.music.showButton = v))} />
      <Field label="Âm lượng mặc định">
        <Num value={Math.round(m.volume * 100)} min={5} max={100} unit="%" onChange={(v) => update((c) => void (c.music.volume = v / 100), 'vol')} />
      </Field>
      <Field label="Fade-in / fade-out">
        <Num value={m.fadeMs} min={0} max={5000} step={100} unit="ms" onChange={(v) => update((c) => void (c.music.fadeMs = v), 'fade')} />
      </Field>
      <div className="mt-3 rounded-xl bg-stone-50 p-3 text-[12px] leading-relaxed text-stone-600">
        <b>Kiểm tra codec file trước khi tải lên:</b>
        <input
          ref={fileRef}
          type="file"
          accept=".m4a,.mp3,.wav,.aac,audio/*"
          className="ml-2 text-[12px]"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setProbe('Đang kiểm tra…');
            const r = await probeAudioFile(f);
            setProbe(`${r.ok ? '✓' : '✕'} ${r.message}${r.duration ? ` (dài ${Math.round(r.duration)}s)` : ''}`);
          }}
        />
        {probe && <p className="mt-1">{probe}</p>}
        <p className="mt-2">
          M4A dùng codec ALAC hoặc HE-AACv2 có thể không phát được trên một số Android/Chrome. Chuyển đổi sang M4A AAC-LC tương thích tuyệt đối bằng ffmpeg:
        </p>
        <code className="mt-1 block rounded bg-white p-2 text-[11px]">ffmpeg -i input.m4a -c:a aac -b:a 160k -ar 44100 -movflags +faststart output.m4a</code>
        <p className="mt-1">Hoặc MP3: <code>ffmpeg -i input.m4a -c:a libmp3lame -b:a 192k output.mp3</code>. Trên máy Mac có thể dùng Music/iTunes → “Create AAC Version”.</p>
        <p className="mt-1 text-stone-400">File thiệp: {wedding.slug}</p>
      </div>
    </Card>
  );
}

function SeoSettings() {
  const { config, update, pickMedia } = useEditor();
  const s = config.seo;
  const set = (k: keyof typeof s, v: string) => update((c) => void (c.seo[k] = v), `seo-${k}`);
  return (
    <Card title="SEO & chia sẻ mạng xã hội" desc="Hiển thị khi gửi link qua Zalo, Messenger, Facebook. Tên khách và thông tin RSVP không bao giờ nằm trong metadata.">
      <Field label="Website title">
        <Text value={s.title} onChange={(v) => set('title', v)} maxLength={90} />
      </Field>
      <Field label="Meta description">
        <Text value={s.description} onChange={(v) => set('description', v)} multiline rows={2} maxLength={200} />
      </Field>
      <Field label="Tiêu đề khi chia sẻ (og:title)">
        <Text value={s.shareTitle} onChange={(v) => set('shareTitle', v)} maxLength={90} />
      </Field>
      <Field label="Mô tả khi chia sẻ (og:description)">
        <Text value={s.shareDescription} onChange={(v) => set('shareDescription', v)} multiline rows={2} maxLength={200} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="ed-label">Ảnh chia sẻ (Open Graph, khuyến nghị 1200×630)</span>
          {s.ogImage && <img src={s.ogImage} alt="" className="mb-2 aspect-[1200/630] w-full rounded-lg object-cover" />}
          <div className="flex gap-2">
            <button className="ed-btn" onClick={async () => { const r = await pickMedia({ kind: 'photo', accept: 'image' }); if (r?.[0]) set('ogImage', r[0].url); }}>
              Chọn ảnh
            </button>
            {s.ogImage && <button className="ed-btn ed-btn-danger" onClick={() => set('ogImage', '')}>Gỡ</button>}
          </div>
          <p className="mt-1 text-[11px] text-stone-400">Để trống = dùng ảnh bìa (Hero).</p>
        </div>
        <div>
          <span className="ed-label">Favicon</span>
          {s.favicon && <img src={s.favicon} alt="" className="mb-2 h-12 w-12 rounded" />}
          <div className="flex gap-2">
            <button className="ed-btn" onClick={async () => { const r = await pickMedia({ kind: 'icon', accept: 'image' }); if (r?.[0]) set('favicon', r[0].url); }}>
              Chọn icon
            </button>
            {s.favicon && <button className="ed-btn ed-btn-danger" onClick={() => set('favicon', '')}>Gỡ</button>}
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-stone-400">Metadata được chèn phía server (Netlify Edge Function) từ bản đã xuất bản – nhớ bấm “Xuất bản” sau khi thay đổi. Zalo/Facebook có thể lưu cache ảnh cũ vài giờ; dùng Facebook Sharing Debugger để làm mới.</p>
    </Card>
  );
}

function Versions() {
  const { wedding, config, replaceConfig, toast, saveNow } = useEditor();
  const [rows, setRows] = useState<VersionRow[]>([]);
  const load = useCallback(() => listVersions(wedding.id).then(setRows).catch((e) => toast(e.message, 'error')), [wedding.id, toast]);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <Card title="Lịch sử phiên bản" desc="Mỗi lần xuất bản được lưu tự động. Khôi phục sẽ nạp phiên bản vào BẢN NHÁP (chưa ảnh hưởng trang công khai cho đến khi xuất bản lại).">
      <button
        className="ed-btn mb-3"
        onClick={async () => {
          const label = prompt('Tên ảnh chụp phiên bản:', `Bản nháp ${new Date().toLocaleString('vi-VN')}`);
          if (!label) return;
          await saveSnapshot(wedding.id, config, label).catch((e) => toast(e.message, 'error'));
          toast('Đã lưu ảnh chụp phiên bản');
          void load();
        }}
      >
        ＋ Lưu ảnh chụp bản nháp hiện tại
      </button>
      <div className="divide-y divide-stone-100 rounded-xl border border-stone-100">
        {!rows.length && <p className="p-4 text-center text-[13px] text-stone-400">Chưa có phiên bản.</p>}
        {rows.map((v) => (
          <div key={v.id} className="flex flex-wrap items-center gap-2 p-3 text-[13px]">
            <span className={`rounded-full px-2 py-0.5 text-[10px] ${v.kind === 'publish' ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}>{v.kind === 'publish' ? 'Xuất bản' : 'Ảnh chụp'}</span>
            <span className="flex-1">{v.label}</span>
            <span className="text-[11px] text-stone-400">{new Date(v.created_at).toLocaleString('vi-VN')}</span>
            <button
              className="ed-btn !px-2 !py-1 !text-[12px]"
              onClick={async () => {
                if (!confirm('Khôi phục phiên bản này vào bản nháp? (Có thể hoàn tác bằng Ctrl/⌘+Z)')) return;
                try {
                  replaceConfig(await getVersionConfig(v.id));
                  setTimeout(() => void saveNow(), 50);
                  toast('Đã khôi phục vào bản nháp');
                } catch (e) {
                  toast((e as Error).message, 'error');
                }
              }}
            >
              Khôi phục
            </button>
            <button
              className="text-[12px] text-rose-400"
              onClick={async () => {
                if (!confirm('Xóa phiên bản này?')) return;
                await deleteVersion(v.id).catch((e) => toast(e.message, 'error'));
                void load();
              }}
            >
              Xóa
            </button>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Backup() {
  const { wedding, config, replaceConfig, toast } = useEditor();
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <Card title="Sao lưu & khôi phục" desc="Tải về toàn bộ dữ liệu (thiết kế, khách mời, RSVP, lời chúc) dưới dạng JSON. File ảnh/nhạc nằm trên Supabase Storage – xem README để sao lưu Storage.">
      <div className="flex flex-wrap gap-2">
        <button
          className="ed-btn ed-btn-primary"
          onClick={async () => {
            try {
              const [guests, rsvps, wishes] = await Promise.all([listGuests(wedding.id), listRsvps(wedding.id), listWishes(wedding.id)]);
              const data = { exportedAt: new Date().toISOString(), slug: wedding.slug, draft_config: config, published_config: wedding.published_config, guests, rsvps, wishes };
              download(`wedding-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json');
            } catch (e) {
              toast((e as Error).message, 'error');
            }
          }}
        >
          Tải bản sao lưu (.json)
        </button>
        <button className="ed-btn" onClick={() => fileRef.current?.click()}>
          Khôi phục từ file…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              const data = JSON.parse(await f.text());
              if (!data.draft_config) throw new Error('File không hợp lệ (thiếu draft_config).');
              if (confirm('Khôi phục THIẾT KẾ từ file sao lưu vào bản nháp?')) {
                replaceConfig(normalizeConfig(data.draft_config));
                toast('Đã khôi phục thiết kế vào bản nháp');
              }
              if (Array.isArray(data.guests) && data.guests.length && confirm(`Nhập thêm ${data.guests.length} khách mời từ file? (Khách hiện có giữ nguyên; link mới sẽ được tạo)`)) {
                await insertGuests(
                  wedding.id,
                  data.guests.map((g: Record<string, unknown>) => ({
                    full_name: String(g.full_name || '').slice(0, 120),
                    salutation: String(g.salutation || ''),
                    display_name: String(g.display_name || ''),
                    group_name: String(g.group_name || ''),
                    invited_count: Number(g.invited_count) || 1,
                    phone: String(g.phone || ''),
                    email: String(g.email || ''),
                    note: String(g.note || ''),
                  })).filter((g: { full_name: string }) => g.full_name),
                );
                toast('Đã nhập khách mời');
              }
            } catch (err) {
              toast('Khôi phục thất bại: ' + (err as Error).message, 'error');
            }
          }}
        />
      </div>
    </Card>
  );
}

export function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      <h1 className="mb-4 text-xl font-semibold text-stone-800">Cài đặt</h1>
      <Card title="Đường dẫn">
        <p className="text-[13px] text-stone-600">
          Trang công khai:{' '}
          <a className="underline" href={siteOrigin()} target="_blank" rel="noopener">
            {siteOrigin()}
          </a>
        </p>
        <p className="mt-1 text-[13px] text-stone-600">Link cá nhân hóa: {siteOrigin()}/invite/[token] · Mã thiệp: {WEDDING_SLUG}</p>
        <p className="mt-2 text-[11px] text-stone-400">Đổi domain: xem README → “Thay đổi domain”, rồi cập nhật VITE_PUBLIC_SITE_URL để link mời dùng domain mới.</p>
      </Card>
      <SeoSettings />
      <MusicSettings />
      <Versions />
      <Backup />
    </div>
  );
}
