import { useEffect, useState } from 'react';
import type { AnimationToggles, CustomFont, Theme } from '../../config/types';
import { PRESET_THEMES, deepen, isValidHex } from '../../config/themes';
import { deleteTheme, listThemes, saveTheme } from '../../lib/api';
import { verifyCustomFont } from '../../lib/fonts';
import { TIMEZONES } from '../../lib/time';
import { ColorInput, Field, FontPicker, Group, Num, Select, Text, Toggle } from '../fields';
import { useEditor } from '../EditorContext';
import { WaxSeal, paperBackground } from '../../invitation/Envelope';
import { tf } from '../../config/defaults';
import { TextFieldEditor, TextStyleEditor } from '../fields';

function Swatch({ t, active, onClick, onDelete }: { t: Theme; active: boolean; onClick: () => void; onDelete?: () => void }) {
  return (
    <div className={`relative rounded-xl border p-2 ${active ? 'border-rose-400 ring-2 ring-rose-100' : 'border-stone-200'}`}>
      <button type="button" className="block w-full text-left" onClick={onClick}>
        <div className="flex h-8 overflow-hidden rounded-md" style={{ background: t.background }}>
          <span className="flex-1" style={{ background: t.primary }} />
          <span className="flex-1" style={{ background: t.secondary }} />
          <span className="w-4" style={{ background: t.text }} />
        </div>
        <p className="mt-1 truncate text-[11px] text-stone-600">{t.name}</p>
      </button>
      {onDelete && (
        <button className="absolute right-1 top-1 rounded bg-white/90 px-1 text-[10px] text-rose-400" onClick={onDelete} aria-label="Xóa theme">
          ✕
        </button>
      )}
    </div>
  );
}

const ANIM_LABELS: Record<keyof AnimationToggles, string> = {
  envelope: 'Envelope Opening',
  letterReveal: 'Letter Reveal',
  fadeIn: 'Fade In',
  fadeUp: 'Fade Up',
  blurReveal: 'Soft Blur Reveal',
  parallax: 'Slow Parallax (ảnh bìa)',
  watercolorReveal: 'Watercolor Reveal',
  floatingFlowers: 'Gentle Floating Flowers',
  smoothScroll: 'Smooth Scroll',
  imageCrossfade: 'Image Crossfade (slideshow)',
};

export function GlobalPanel() {
  const { config, update, wedding, toast, pickMedia } = useEditor();
  const [saved, setSaved] = useState<Theme[]>([]);
  const [fontBusy, setFontBusy] = useState(false);
  const t = config.theme;

  useEffect(() => {
    listThemes(wedding.id).then(setSaved).catch(() => undefined);
  }, [wedding.id]);

  const setTheme = (p: Partial<Theme>, g = 'theme') => update((c) => void (c.theme = { ...c.theme, ...p }), g);

  const addFont = async () => {
    const r = await pickMedia({ kind: 'font', accept: 'font' });
    const a = r?.[0];
    if (!a) return;
    const ext = (a.path.split('.').pop() || '').toLowerCase();
    const format = ({ ttf: 'truetype', otf: 'opentype', woff: 'woff', woff2: 'woff2' } as const)[ext as 'ttf'];
    if (!format) return toast('Chỉ hỗ trợ TTF, OTF, WOFF, WOFF2', 'error');
    const family = prompt('Đặt tên cho font (tên hiển thị trong Font Picker):', a.name.replace(/\.[^.]+$/, ''))?.trim();
    if (!family) return;
    const weight = Number(prompt('Độ đậm của file font này (100–900):', '400')) || 400;
    if (!confirm('Bạn xác nhận có quyền sử dụng font này trên website (giấy phép web/embedding)?')) return;
    setFontBusy(true);
    const font: CustomFont = { family, url: a.url, format, weight };
    const ok = await verifyCustomFont(font).catch(() => false);
    font.vietnameseOk = ok;
    update((c) => void (c.customFonts = [...c.customFonts.filter((f) => !(f.family === family && (f.weight || 400) === weight)), font]));
    setFontBusy(false);
    toast(ok ? `Đã thêm “${family}” – đạt chuẩn dấu tiếng Việt` : `“${family}” THIẾU glyph tiếng Việt – font sẽ không hiển thị trong Font Picker`, ok ? 'ok' : 'error');
  };

  return (
    <div>
      <Group title="Thông tin chung">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Tên cô dâu">
            <Text value={config.couple.bride} onChange={(v) => update((c) => void (c.couple.bride = v), 'cb')} />
          </Field>
          <Field label="Tên chú rể">
            <Text value={config.couple.groom} onChange={(v) => update((c) => void (c.couple.groom = v), 'cg')} />
          </Field>
          <Field label="Ngày cưới">
            <input className="ed-input" type="date" value={config.couple.date} onChange={(e) => update((c) => void (c.couple.date = e.target.value))} />
          </Field>
          <Field label="Giờ tiệc">
            <input className="ed-input" type="time" value={config.couple.time} onChange={(e) => update((c) => void (c.couple.time = e.target.value))} />
          </Field>
        </div>
        <Field label="Múi giờ">
          <Select value={config.couple.timezone} onChange={(v) => update((c) => void (c.couple.timezone = v))} options={TIMEZONES.map((z) => ({ value: z, label: z }))} />
        </Field>
        <p className="text-[11px] text-stone-400">Dùng biến {'{bride}'} {'{groom}'} {'{guest}'} {'{date}'} trong bất kỳ ô văn bản nào để tự điền.</p>
      </Group>

      <Group title="Bảng màu">
        <div className="grid grid-cols-3 gap-2">
          {PRESET_THEMES.map((p) => (
            <Swatch key={p.id} t={p} active={t.id === p.id} onClick={() => update((c) => void (c.theme = { ...p }))} />
          ))}
          {saved.map((p) => (
            <Swatch
              key={p.id}
              t={p}
              active={t.id === p.id}
              onClick={() => update((c) => void (c.theme = { ...p }))}
              onDelete={async () => {
                if (!confirm(`Xóa theme “${p.name}”?`)) return;
                await deleteTheme(p.id).catch((e) => toast(e.message, 'error'));
                setSaved((s) => s.filter((x) => x.id !== p.id));
              }}
            />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-2">
          {(
            [
              ['primary', 'Màu chủ đạo 1'],
              ['secondary', 'Màu chủ đạo 2'],
              ['background', 'Màu nền'],
              ['text', 'Màu chữ'],
              ['button', 'Màu nút'],
              ['buttonText', 'Chữ trên nút'],
              ['icon', 'Màu icon'],
              ['decor', 'Màu họa tiết'],
            ] as [keyof Theme, string][]
          ).map(([k, label]) => (
            <Field key={k} label={label}>
              <ColorInput
                value={(t[k] as string) || ''}
                allowVars={false}
                onChange={(v) => {
                  if (v && !isValidHex(v)) return;
                  setTheme({ [k]: v || undefined, id: t.id.startsWith('custom') ? t.id : `custom-${Date.now()}`, name: t.id.startsWith('custom') ? t.name : 'Tùy chỉnh' }, `theme-${k}`);
                }}
              />
            </Field>
          ))}
        </div>
        <p className="mb-2 text-[11px] text-stone-400">Màu nút mặc định = màu chủ đạo 1 đậm hơn ({deepen(t.primary, 0.4)}) để đủ tương phản.</p>
        <button
          className="ed-btn w-full"
          onClick={async () => {
            const name = prompt('Tên bảng màu:', t.name === 'Tùy chỉnh' ? '' : `${t.name} (của tôi)`);
            if (!name) return;
            try {
              await saveTheme(wedding.id, { ...t, name });
              setSaved(await listThemes(wedding.id));
              toast('Đã lưu bảng màu');
            } catch (e) {
              toast((e as Error).message, 'error');
            }
          }}
        >
          Lưu bảng màu hiện tại
        </button>
      </Group>

      <Group title="Font chữ toàn thiệp">
        <Field label="Tiêu đề (Serif)">
          <FontPicker value={config.fonts.heading} onChange={(f) => update((c) => void (c.fonts.heading = f || 'Cormorant Garamond'))} />
        </Field>
        <Field label="Nội dung (Sans)">
          <FontPicker value={config.fonts.body} onChange={(f) => update((c) => void (c.fonts.body = f || 'Be Vietnam Pro'))} />
        </Field>
        <Field label="Chữ viết tay (Script)">
          <FontPicker value={config.fonts.script} onChange={(f) => update((c) => void (c.fonts.script = f || 'Great Vibes'))} />
        </Field>
        <Field label="Cỡ chữ nội dung">
          <Num value={config.fonts.baseSize} min={13} max={20} unit="px" onChange={(v) => update((c) => void (c.fonts.baseSize = v), 'bs')} />
        </Field>
        <p className="mb-2 text-[11px] text-stone-400">Từng đoạn chữ có thể chọn font riêng qua nút “Aa Kiểu chữ” – phối nhiều font trong cùng section.</p>
        <span className="ed-label">Font đã tải lên</span>
        {config.customFonts.length === 0 && <p className="mb-2 text-[12px] text-stone-400">Chưa có.</p>}
        {config.customFonts.map((f, i) => (
          <div key={`${f.family}-${i}`} className="mb-1 flex items-center justify-between rounded-lg bg-stone-50 px-2 py-1.5 text-[12px]">
            <span style={{ fontFamily: `"${f.family}"` }}>
              {f.family} · {f.weight || 400}
            </span>
            <span className={f.vietnameseOk ? 'text-emerald-600' : 'text-rose-500'}>{f.vietnameseOk ? '✓ Tiếng Việt' : '✕ Thiếu dấu'}</span>
            <button className="text-rose-400" onClick={() => update((c) => void c.customFonts.splice(i, 1))}>
              ✕
            </button>
          </div>
        ))}
        <button className="ed-btn mt-1 w-full" onClick={addFont} disabled={fontBusy}>
          {fontBusy ? 'Đang kiểm tra dấu tiếng Việt…' : '＋ Tải font riêng (TTF/OTF/WOFF/WOFF2)'}
        </button>
      </Group>

      <Group title="Hiệu ứng chuyển động">
        {(Object.keys(ANIM_LABELS) as (keyof AnimationToggles)[]).map((k) => (
          <Toggle key={k} label={ANIM_LABELS[k]} checked={config.animations[k]} onChange={(v) => update((c) => void (c.animations[k] = v))} />
        ))}
        <p className="text-[11px] text-stone-400">Thiết bị bật “Giảm chuyển động” (prefers-reduced-motion) sẽ tự tắt toàn bộ hiệu ứng.</p>
      </Group>
    </div>
  );
}

export function EnvelopePanel() {
  const { config, update } = useEditor();
  const e = config.envelope;
  const set = (mut: (x: typeof e) => void, g?: string) => update((c) => mut(c.envelope), g ? `env-${g}` : undefined);
  return (
    <div>
      <Group title="Phong thư">
        <Toggle label="Bật màn hình phong thư" checked={e.enabled} onChange={(v) => set((x) => void (x.enabled = v))} />
        <div className="mb-3 flex items-center gap-3 rounded-xl p-3" style={{ background: e.background }}>
          <div className="h-14 w-20 rounded" style={paperBackground(e.paperColor, e.paperTexture)} />
          <WaxSeal color={e.sealColor} shape={e.sealShape} initials={e.initials} initialsColor={e.initialsColor} size={52} />
        </div>
        <div className="grid grid-cols-2 gap-x-2">
          <Field label="Màu nền màn hình">
            <ColorInput value={e.background} allowVars={false} onChange={(v) => set((x) => void (x.background = v || '#F6EEE8'), 'bg')} />
          </Field>
          <Field label="Màu giấy phong thư">
            <ColorInput value={e.paperColor} allowVars={false} onChange={(v) => set((x) => void (x.paperColor = v || '#FFFDF9'), 'paper')} />
          </Field>
          <Field label="Màu lớp lót">
            <ColorInput value={e.linerColor} allowVars={false} onChange={(v) => set((x) => void (x.linerColor = v || '#F3CED6'), 'liner')} />
          </Field>
          <Field label="Màu lá thư">
            <ColorInput value={e.letterColor} allowVars={false} onChange={(v) => set((x) => void (x.letterColor = v || '#FFFFFF'), 'letter')} />
          </Field>
        </div>
        <Field label="Chất liệu giấy">
          <Select value={e.paperTexture} onChange={(v) => set((x) => void (x.paperTexture = v))} options={[{ value: 'linen', label: 'Giấy mỹ thuật vân linen' }, { value: 'cotton', label: 'Giấy cotton' }, { value: 'smooth', label: 'Giấy trơn' }]} />
        </Field>
        <Toggle label="Họa tiết hoa màu nước ở góc" checked={e.showFlowers} onChange={(v) => set((x) => void (x.showFlowers = v))} />
      </Group>
      <Group title="Sáp niêm phong">
        <Field label="Hình dạng">
          <Select value={e.sealShape} onChange={(v) => set((x) => void (x.sealShape = v))} options={[{ value: 'heart', label: 'Trái tim' }, { value: 'circle', label: 'Tròn' }, { value: 'flower', label: 'Hoa' }]} />
        </Field>
        <div className="grid grid-cols-2 gap-x-2">
          <Field label="Màu sáp">
            <ColorInput value={e.sealColor} allowVars={false} onChange={(v) => set((x) => void (x.sealColor = v || '#E7A9B6'), 'seal')} />
          </Field>
          <Field label="Màu chữ trên sáp">
            <ColorInput value={e.initialsColor} allowVars={false} onChange={(v) => set((x) => void (x.initialsColor = v || '#FFFFFF'), 'ic')} />
          </Field>
        </div>
        <Field label="Chữ viết tắt trên sáp">
          <Text value={e.initials} maxLength={8} onChange={(v) => set((x) => void (x.initials = v), 'ini')} />
        </Field>
      </Group>
      <Group title="Hiệu ứng mở thư">
        <Field label="Kiểu">
          <Select value={e.effect} onChange={(v) => set((x) => void (x.effect = v))} options={[{ value: 'classic', label: 'Cổ điển: sáp → nắp mở → thư trượt lên' }, { value: 'fade', label: 'Mờ dần sang lá thư' }, { value: 'instant', label: 'Không hiệu ứng' }]} />
        </Field>
        <Field label="Tốc độ" hint="Lớn hơn = chậm hơn">
          <Num value={e.speed} min={0.5} max={2} step={0.1} unit="×" onChange={(v) => set((x) => void (x.speed = v), 'spd')} />
        </Field>
        <TextFieldEditor label="Dòng hướng dẫn" value={e.hint} onChange={(v) => set((x) => void (x.hint = v), 'hint')} />
      </Group>
      <Group title="Nội dung lá thư">
        <TextFieldEditor label="Tiêu đề" value={e.title} onChange={(v) => set((x) => void (x.title = v), 't')} />
        <TextFieldEditor label="Lời mời" value={e.invitePrefix} onChange={(v) => set((x) => void (x.invitePrefix = v), 'ip')} />
        <Field label="Tên khách khi mở link chung" hint="Link cá nhân hóa sẽ tự hiển thị tên khách mời.">
          <Text value={e.guestFallback} onChange={(v) => set((x) => void (x.guestFallback = v), 'gf')} />
        </Field>
        <span className="ed-label">Kiểu chữ tên khách</span>
        <div className="mb-3">
          <TextStyleEditor value={e.guestStyle} onChange={(s) => set((x) => void (x.guestStyle = s), 'gs')} />
        </div>
        <TextFieldEditor label="Dòng mời" value={e.inviteLine} onChange={(v) => set((x) => void (x.inviteLine = v), 'il')} multiline />
        <TextFieldEditor label="Tên cô dâu & chú rể" value={e.couple} onChange={(v) => set((x) => void (x.couple = v), 'cp')} />
        <TextFieldEditor label="Ngày cưới" value={e.date} onChange={(v) => set((x) => void (x.date = v), 'dt')} />
        <TextFieldEditor label="Nút CTA" value={e.cta || tf('Chi tiết thư mời')} onChange={(v) => set((x) => void (x.cta = v), 'cta')} />
      </Group>
    </div>
  );
}
