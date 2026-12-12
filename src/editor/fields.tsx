import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ImageRef, TextField, TextStyle } from '../config/types';
import { isValidHex } from '../config/themes';
import {
  CATEGORY_LABEL,
  FONT_LIBRARY,
  loadLibraryFont,
  verifyLibraryFont,
  type FontCategory,
} from '../lib/fonts';
import { useEditor } from './EditorContext';

// ---------------- Cơ bản ----------------
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-3">
      <label className="ed-label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] leading-snug text-stone-400">{hint}</p>}
    </div>
  );
}

export function Group({ title, children, defaultOpen = true, right }: { title: string; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-stone-100 py-3">
      <div className="flex items-center justify-between">
        <button type="button" className="flex flex-1 items-center gap-2 text-left text-[12px] font-semibold tracking-wide text-stone-600 uppercase" onClick={() => setOpen((v) => !v)}>
          <span className={`inline-block transition ${open ? 'rotate-90' : ''}`}>›</span>
          {title}
        </button>
        {right}
      </div>
      {open && <div className="pt-3">{children}</div>}
    </div>
  );
}

export function Text({ value, onChange, placeholder, multiline, rows = 3, maxLength }: { value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; rows?: number; maxLength?: number }) {
  return multiline ? (
    <textarea className="ed-input resize-y" rows={rows} value={value} placeholder={placeholder} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
  ) : (
    <input className="ed-input" value={value} placeholder={placeholder} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} />
  );
}

export function Num({ value, onChange, min = 0, max = 100, step = 1, unit = '' }: { value: number | undefined; onChange: (v: number) => void; min?: number; max?: number; step?: number; unit?: string }) {
  const v = value ?? min;
  return (
    <div className="flex items-center gap-2">
      <input type="range" className="ed-range" min={min} max={max} step={step} value={v} onChange={(e) => onChange(Number(e.target.value))} />
      <input
        className="ed-input !w-[68px] !px-2 text-right tabular-nums"
        type="number"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n)));
        }}
      />
      {unit && <span className="w-5 text-[11px] text-stone-400">{unit}</span>}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="mb-2 flex cursor-pointer items-center justify-between gap-3 text-[13px] text-stone-600">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${checked ? 'bg-[#C98A97]' : 'bg-stone-300'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
    </label>
  );
}

export function Select<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <select className="ed-input" value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-[10px] bg-stone-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-[8px] px-2 py-1.5 text-[12px] transition ${value === o.value ? 'bg-white font-medium text-stone-800 shadow-sm' : 'text-stone-500'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------------- Màu ----------------
const SWATCHES = ['var(--c-primary)', 'var(--c-secondary)', 'var(--c-accent)', 'var(--c-text)', 'var(--c-bg)', '#FFFFFF', '#000000', ''];

export function ColorInput({ value, onChange, allowVars = true, allowEmpty = true }: { value: string | undefined; onChange: (v: string) => void; allowVars?: boolean; allowEmpty?: boolean }) {
  const { config } = useEditor();
  const [draft, setDraft] = useState(value || '');
  useEffect(() => setDraft(value || ''), [value]);
  const resolve = (v: string) => {
    const map: Record<string, string> = {
      'var(--c-primary)': config.theme.primary,
      'var(--c-secondary)': config.theme.secondary,
      'var(--c-text)': config.theme.text,
      'var(--c-bg)': config.theme.background,
      'var(--c-accent)': config.theme.button || '#B98A93',
      'var(--c-soft)': config.theme.primary,
    };
    return map[v] || (isValidHex(v) ? v : '#ffffff');
  };
  const swatches = SWATCHES.filter((s) => (allowVars || !s.startsWith('var')) && (allowEmpty || s));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <input
          type="color"
          className="h-8 w-10 shrink-0 cursor-pointer rounded-md border border-stone-200 bg-white p-0.5"
          value={resolve(value || '')}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
        />
        <input
          className="ed-input font-mono"
          value={draft}
          placeholder="#HEX hoặc để trống"
          onChange={(e) => {
            setDraft(e.target.value);
            const v = e.target.value.trim();
            if (!v || isValidHex(v) || v.startsWith('var(') || v.startsWith('rgba(')) onChange(v.startsWith('#') ? v.toUpperCase() : v);
          }}
        />
      </div>
      <div className="flex flex-wrap gap-1">
        {swatches.map((s) => (
          <button
            key={s || 'none'}
            type="button"
            title={s ? s.replace('var(--c-', '').replace(')', '') : 'Mặc định'}
            onClick={() => onChange(s)}
            className="h-5 w-5 rounded-full border border-stone-200"
            style={{ background: s ? resolve(s) : 'repeating-linear-gradient(45deg,#eee 0 3px,#fff 3px 6px)', outline: value === s ? '2px solid #C98A97' : undefined }}
          />
        ))}
      </div>
    </div>
  );
}

// ---------------- Font picker ----------------
export function FontPicker({ value, onChange, weight, onWeight }: { value: string | undefined; onChange: (family: string) => void; weight?: number; onWeight?: (w: number) => void }) {
  const { config } = useEditor();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<FontCategory | 'all' | 'custom'>('all');
  const [verified, setVerified] = useState<Record<string, number[] | 'pending'>>({});
  const [sample, setSample] = useState('Gia Mỹ & Bảo Việt – Trân trọng kính mời');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      for (const f of FONT_LIBRARY) {
        if (!alive) return;
        if (verified[f.family] && verified[f.family] !== 'pending') continue;
        setVerified((v) => ({ ...v, [f.family]: 'pending' }));
        const ws = await verifyLibraryFont(f);
        if (!alive) return;
        setVerified((v) => ({ ...v, [f.family]: ws }));
      }
    })();
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => {
      alive = false;
      document.removeEventListener('mousedown', onDoc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // nạp font đang chọn để xem trước
  useEffect(() => {
    if (value) loadLibraryFont(value);
  }, [value]);

  const fonts = useMemo(() => {
    const lib = FONT_LIBRARY.filter((f) => (cat === 'all' || cat === f.category) && f.family.toLowerCase().includes(q.toLowerCase())).map((f) => ({
      family: f.family,
      category: f.category as FontCategory | 'custom',
      status: verified[f.family],
    }));
    const custom = config.customFonts
      .filter((f) => (cat === 'all' || cat === 'custom') && f.family.toLowerCase().includes(q.toLowerCase()))
      .map((f) => ({ family: f.family, category: 'custom' as const, status: f.vietnameseOk ? [f.weight || 400] : ([] as number[]) }));
    return [...custom, ...lib];
  }, [cat, q, verified, config.customFonts]);

  const currentWeights = (() => {
    const v = value ? verified[value] : undefined;
    if (Array.isArray(v)) return v;
    const cf = config.customFonts.find((f) => f.family === value);
    if (cf) return [cf.weight || 400];
    return FONT_LIBRARY.find((f) => f.family === value)?.weights || [400];
  })();

  return (
    <div className="relative" ref={ref}>
      <div className="flex gap-2">
        <button type="button" className="ed-input flex-1 truncate text-left" style={{ fontFamily: value ? `"${value}"` : undefined }} onClick={() => setOpen((v) => !v)}>
          {value || 'Font mặc định'}
        </button>
        {onWeight && (
          <select className="ed-input !w-[84px]" value={weight || 400} onChange={(e) => onWeight(Number(e.target.value))}>
            {[...new Set([...currentWeights, weight || 400])].sort((a, b) => a - b).map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        )}
      </div>
      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 rounded-xl border border-stone-200 bg-white p-2 shadow-xl">
          <input className="ed-input mb-2" autoFocus placeholder="Tìm font…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="mb-2 flex flex-wrap gap-1">
            {(['all', 'serif', 'sans', 'script', 'custom'] as const).map((c) => (
              <button key={c} type="button" onClick={() => setCat(c)} className={`rounded-full px-2 py-0.5 text-[11px] ${cat === c ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-600'}`}>
                {c === 'all' ? 'Tất cả' : CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
          <input className="ed-input mb-2 !text-[11px]" value={sample} onChange={(e) => setSample(e.target.value)} placeholder="Câu xem trước" />
          <div className="ed-scroll max-h-72 overflow-y-auto">
            <button type="button" className="w-full rounded-lg px-2 py-1.5 text-left text-[12px] text-stone-500 hover:bg-stone-50" onClick={() => { onChange(''); setOpen(false); }}>
              Dùng font mặc định của section
            </button>
            {fonts.map((f) => {
              const st = f.status;
              const ok = Array.isArray(st) && st.length > 0;
              const pending = st === 'pending' || st === undefined;
              if (!pending && !ok) return null; // chỉ hiển thị font đạt chuẩn tiếng Việt
              return (
                <button
                  key={f.family}
                  type="button"
                  disabled={!ok}
                  onClick={() => {
                    onChange(f.family);
                    if (onWeight && Array.isArray(st) && weight && !st.includes(weight)) onWeight(st.includes(400) ? 400 : st[0]);
                    setOpen(false);
                  }}
                  className={`block w-full rounded-lg px-2 py-2 text-left hover:bg-stone-50 ${value === f.family ? 'bg-rose-50' : ''}`}
                >
                  <div className="flex items-center justify-between text-[11px] text-stone-400">
                    <span>
                      {f.family} · {CATEGORY_LABEL[f.category]}
                    </span>
                    <span>{pending ? 'đang kiểm tra dấu…' : `✓ Tiếng Việt · ${(st as number[]).join(', ')}`}</span>
                  </div>
                  <div className="truncate text-[18px] text-stone-700" style={{ fontFamily: `"${f.family}", sans-serif` }}>
                    {sample}
                  </div>
                </button>
              );
            })}
          </div>
          {FONT_LIBRARY.every((f) => Array.isArray(verified[f.family])) && FONT_LIBRARY.every((f) => !(verified[f.family] as number[]).length) && (
            <p className="mt-2 rounded-lg bg-amber-50 p-2 text-[11px] text-amber-700">
              Không tải được font từ Google Fonts để kiểm tra (mất mạng hoặc bị chặn). Hãy kiểm tra kết nối rồi mở lại Font Picker.
            </p>
          )}
          <p className="mt-2 text-[10px] leading-snug text-stone-400">
            Mỗi font & độ đậm được kiểm tra thực tế từng ký tự có dấu (ă â đ ê ô ơ ư + 5 thanh) trên trình duyệt này. Font không đạt sẽ tự ẩn.
          </p>
        </div>
      )}
    </div>
  );
}

// ---------------- Text style ----------------
export function TextStyleEditor({ value, onChange, compact }: { value: TextStyle | undefined; onChange: (s: TextStyle) => void; compact?: boolean }) {
  const s = value || {};
  const set = (p: Partial<TextStyle>) => onChange({ ...s, ...p });
  return (
    <div className="space-y-2 rounded-xl bg-stone-50 p-2.5">
      <FontPicker value={s.font} onChange={(font) => set({ font: font || undefined })} weight={s.weight} onWeight={(weight) => set({ weight })} />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className="ed-label">Cỡ chữ (mobile)</span>
          <input className="ed-input" type="number" min={8} max={160} value={s.size ?? ''} placeholder="auto" onChange={(e) => set({ size: e.target.value ? Number(e.target.value) : undefined })} />
        </div>
        <div>
          <span className="ed-label">Cỡ chữ (desktop)</span>
          <input className="ed-input" type="number" min={8} max={200} value={s.sizeDesktop ?? ''} placeholder="= mobile" onChange={(e) => set({ sizeDesktop: e.target.value ? Number(e.target.value) : undefined })} />
        </div>
      </div>
      {!compact && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="ed-label">Giãn chữ (em)</span>
              <input className="ed-input" type="number" step={0.01} min={-0.1} max={1} value={s.letterSpacing ?? ''} placeholder="0" onChange={(e) => set({ letterSpacing: e.target.value === '' ? undefined : Number(e.target.value) })} />
            </div>
            <div>
              <span className="ed-label">Giãn dòng</span>
              <input className="ed-input" type="number" step={0.05} min={0.8} max={3} value={s.lineHeight ?? ''} placeholder="auto" onChange={(e) => set({ lineHeight: e.target.value === '' ? undefined : Number(e.target.value) })} />
            </div>
          </div>
          <Segmented
            value={(s.align || 'inherit') as 'left' | 'center' | 'right' | 'justify' | 'inherit'}
            onChange={(v) => set({ align: v === 'inherit' ? undefined : v })}
            options={[
              { value: 'inherit', label: 'Auto' },
              { value: 'left', label: '⟸' },
              { value: 'center', label: '≡' },
              { value: 'right', label: '⟹' },
              { value: 'justify', label: '☰' },
            ]}
          />
          <div className="grid grid-cols-2 gap-2">
            <Select
              value={s.transform || 'none'}
              onChange={(transform) => set({ transform })}
              options={[
                { value: 'none', label: 'Aa – Giữ nguyên' },
                { value: 'uppercase', label: 'AA – In hoa' },
                { value: 'lowercase', label: 'aa – In thường' },
                { value: 'capitalize', label: 'Aa – Hoa chữ đầu' },
              ]}
            />
            <button type="button" className={`ed-btn ${s.italic ? '!bg-stone-800 !text-white' : ''}`} onClick={() => set({ italic: !s.italic })}>
              <i>Nghiêng</i>
            </button>
          </div>
          <div>
            <span className="ed-label">Màu chữ</span>
            <ColorInput value={s.color} onChange={(color) => set({ color: color || undefined })} />
          </div>
          <div>
            <span className="ed-label">Độ trong suốt</span>
            <Num value={Math.round((s.opacity ?? 1) * 100)} min={10} max={100} unit="%" onChange={(v) => set({ opacity: v === 100 ? undefined : v / 100 })} />
          </div>
          <div>
            <span className="ed-label">Đổ bóng chữ</span>
            <Select
              value={(s.shadow || '') as string}
              onChange={(shadow) => set({ shadow: shadow || undefined })}
              options={[
                { value: '', label: 'Không' },
                { value: '0 1px 8px rgba(0,0,0,.18)', label: 'Rất nhẹ' },
                { value: '0 2px 18px rgba(0,0,0,.28)', label: 'Nhẹ (trên ảnh)' },
                { value: '0 0 14px rgba(255,255,255,.8)', label: 'Viền sáng' },
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}

export function TextFieldEditor({ label, value, onChange, multiline, hint }: { label: string; value: TextField; onChange: (v: TextField) => void; multiline?: boolean; hint?: string }) {
  const [styleOpen, setStyleOpen] = useState(false);
  return (
    <div className="mb-3">
      <div className="mb-1 flex items-center justify-between">
        <span className="ed-label !mb-0">{label}</span>
        <div className="flex items-center gap-1">
          <button type="button" title={value.hidden ? 'Hiện dòng này' : 'Ẩn dòng này'} className="rounded px-1.5 py-0.5 text-[11px] text-stone-500 hover:bg-stone-100" onClick={() => onChange({ ...value, hidden: !value.hidden })}>
            {value.hidden ? '◌ Ẩn' : '● Hiện'}
          </button>
          <button type="button" className={`rounded px-1.5 py-0.5 text-[11px] hover:bg-stone-100 ${styleOpen ? 'bg-stone-100 text-stone-800' : 'text-stone-500'}`} onClick={() => setStyleOpen((v) => !v)}>
            Aa Kiểu chữ
          </button>
        </div>
      </div>
      <Text value={value.text} onChange={(text) => onChange({ ...value, text })} multiline={multiline} />
      {hint && <p className="mt-1 text-[11px] text-stone-400">{hint}</p>}
      {styleOpen && (
        <div className="mt-2">
          <TextStyleEditor value={value.style} onChange={(style) => onChange({ ...value, style })} />
        </div>
      )}
    </div>
  );
}

// ---------------- Image ----------------
export function ImageField({ label, value, onChange, kind = 'photo', allowAdjust = true }: { label: string; value: ImageRef | null | undefined; onChange: (v: ImageRef | null) => void; kind?: 'photo' | 'portrait' | 'venue' | 'decor' | 'qr' | 'icon'; allowAdjust?: boolean }) {
  const { pickMedia } = useEditor();
  const [adjust, setAdjust] = useState(false);
  const [focusMode, setFocusMode] = useState<'desktop' | 'mobile'>('desktop');
  const img = value || null;
  const set = (p: Partial<ImageRef>) => img && onChange({ ...img, ...p });
  const fx = focusMode === 'desktop' ? img?.focalX ?? 50 : img?.focalXMobile ?? img?.focalX ?? 50;
  const fy = focusMode === 'desktop' ? img?.focalY ?? 50 : img?.focalYMobile ?? img?.focalY ?? 50;

  return (
    <div className="mb-3">
      <span className="ed-label">{label}</span>
      <div className="flex gap-2">
        <div
          className="relative h-20 w-20 shrink-0 cursor-crosshair overflow-hidden rounded-lg border border-stone-200 bg-stone-50"
          onClick={(e) => {
            if (!img) return;
            const r = e.currentTarget.getBoundingClientRect();
            const x = Math.round(((e.clientX - r.left) / r.width) * 100);
            const y = Math.round(((e.clientY - r.top) / r.height) * 100);
            set(focusMode === 'desktop' ? { focalX: x, focalY: y } : { focalXMobile: x, focalYMobile: y });
          }}
          title="Bấm vào ảnh để chọn tiêu điểm"
        >
          {img?.url ? (
            <>
              <img src={img.url} alt="" className="h-full w-full object-cover" />
              <span className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow" style={{ left: `${fx}%`, top: `${fy}%`, background: '#C98A97' }} />
            </>
          ) : (
            <span className="flex h-full items-center justify-center text-[10px] text-stone-400">Chưa có ảnh</span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <button
            type="button"
            className="ed-btn"
            onClick={async () => {
              const r = await pickMedia({ kind, accept: 'image' });
              if (r?.[0]) onChange({ ...(img || {}), url: r[0].url, alt: img?.alt || '' });
            }}
          >
            {img?.url ? 'Đổi ảnh' : 'Chọn / tải ảnh'}
          </button>
          {img?.url && (
            <div className="flex gap-1.5">
              {allowAdjust && (
                <button type="button" className="ed-btn flex-1" onClick={() => setAdjust((v) => !v)}>
                  Chỉnh ảnh
                </button>
              )}
              <button type="button" className="ed-btn ed-btn-danger" onClick={() => onChange(null)}>
                Gỡ
              </button>
            </div>
          )}
        </div>
      </div>
      {img?.url && adjust && allowAdjust && (
        <div className="mt-2 space-y-2 rounded-xl bg-stone-50 p-2.5">
          <div>
            <span className="ed-label">Tiêu điểm (bấm vào ảnh nhỏ ở trên) cho:</span>
            <Segmented value={focusMode} onChange={setFocusMode} options={[{ value: 'desktop', label: 'Desktop' }, { value: 'mobile', label: 'Mobile' }]} />
          </div>
          <div>
            <span className="ed-label">Phóng to / crop</span>
            <Num value={img.zoom ?? 1} min={1} max={3} step={0.05} onChange={(zoom) => set({ zoom })} />
          </div>
          <div>
            <span className="ed-label">Độ sáng</span>
            <Num value={img.brightness ?? 100} min={40} max={160} unit="%" onChange={(brightness) => set({ brightness })} />
          </div>
          <div>
            <span className="ed-label">Tương phản</span>
            <Num value={img.contrast ?? 100} min={40} max={160} unit="%" onChange={(contrast) => set({ contrast })} />
          </div>
          <div>
            <span className="ed-label">Bão hòa</span>
            <Num value={img.saturate ?? 100} min={0} max={200} unit="%" onChange={(saturate) => set({ saturate })} />
          </div>
          <div>
            <span className="ed-label">Làm mờ</span>
            <Num value={img.blur ?? 0} min={0} max={12} step={0.5} unit="px" onChange={(blur) => set({ blur })} />
          </div>
          <div>
            <span className="ed-label">Tỷ lệ khung</span>
            <Select
              value={img.aspect || 'auto'}
              onChange={(aspect) => set({ aspect })}
              options={[
                { value: 'auto', label: 'Mặc định của bố cục' },
                { value: '1/1', label: '1:1 Vuông' },
                { value: '3/4', label: '3:4 Dọc' },
                { value: '4/5', label: '4:5 Dọc' },
                { value: '2/3', label: '2:3 Dọc' },
                { value: '16/9', label: '16:9 Ngang' },
                { value: '4/3', label: '4:3 Ngang' },
              ]}
            />
          </div>
          <div>
            <span className="ed-label">Mô tả ảnh (alt)</span>
            <Text value={img.alt || ''} onChange={(alt) => set({ alt })} />
          </div>
          <button type="button" className="ed-btn w-full" onClick={() => onChange({ url: img.url, alt: img.alt })}>
            Đặt lại chỉnh sửa
          </button>
        </div>
      )}
    </div>
  );
}

/** Danh sách có nút thêm/xóa/sắp xếp lên-xuống đơn giản (dùng trong panel). */
export function MoveButtons({ onUp, onDown, onRemove }: { onUp?: () => void; onDown?: () => void; onRemove?: () => void }) {
  return (
    <div className="flex items-center gap-0.5">
      {onUp && (
        <button type="button" className="rounded p-1 text-stone-400 hover:bg-stone-100" onClick={onUp} aria-label="Lên">
          ↑
        </button>
      )}
      {onDown && (
        <button type="button" className="rounded p-1 text-stone-400 hover:bg-stone-100" onClick={onDown} aria-label="Xuống">
          ↓
        </button>
      )}
      {onRemove && (
        <button type="button" className="rounded p-1 text-rose-400 hover:bg-rose-50" onClick={onRemove} aria-label="Xóa">
          ✕
        </button>
      )}
    </div>
  );
}

export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  const a = [...arr];
  if (to < 0 || to >= a.length) return a;
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x);
  return a;
}
