import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Invitation } from '../invitation/Invitation';
import type { ElementBox, HeroLayer, SectionOf } from '../config/types';
import { useEditor } from './EditorContext';
import { SectionsPanel } from './panels/SectionsPanel';
import { PropertiesPanel } from './panels/PropertiesPanel';
import { music } from '../lib/audio';
import type { Selection } from '../invitation/context';

const DEVICES = {
  mobile: { w: 390, label: 'Mobile' },
  tablet: { w: 820, label: 'Tablet' },
  desktop: { w: 1280, label: 'Desktop' },
} as const;
type Device = keyof typeof DEVICES;

export function FullPreview({ onClose }: { onClose: () => void }) {
  const { config } = useEditor();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      music.stopForEditor();
    };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[200] overflow-y-auto bg-white">
      <button className="fixed left-3 top-3 z-[300] rounded-full bg-stone-900/85 px-4 py-2 text-[12px] text-white shadow-lg" onClick={onClose}>
        ✕ Đóng xem trước (bản nháp)
      </button>
      <Invitation config={config} mode="public" canSubmit={false} submitBlockedReason="Đây là bản xem trước bản nháp – form không gửi dữ liệu thật." />
    </div>,
    document.body,
  );
}

export function EditorPage() {
  const { config, update, selection, setSelection, undo, redo, canUndo, canRedo } = useEditor();
  const [device, setDevice] = useState<Device>('mobile');
  const [scale, setScale] = useState(1);
  const [sheet, setSheet] = useState<'sections' | 'props' | null>(null);
  const [preview, setPreview] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, (e.contentRect.width - 32) / DEVICES[device].w)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [device]);

  const onSelect = useCallback(
    (s: Selection) => {
      setSelection(s);
      if (window.innerWidth < 1024) setSheet('props');
    },
    [setSelection],
  );

  const onPatchLayer = useCallback(
    (sectionId: string, layerId: string, patch: Partial<HeroLayer>) =>
      update((c) => {
        const s = c.sections.find((x) => x.id === sectionId) as SectionOf<'hero'> | undefined;
        const l = s?.data.layers.find((x) => x.id === layerId);
        if (l) Object.assign(l, patch);
      }, `drag-${layerId}`),
    [update],
  );

  const onPatchElementBox = useCallback(
    (sectionId: string, elementId: string, patch: Partial<ElementBox>) =>
      update((c) => {
        const s = c.sections.find((x) => x.id === sectionId) as SectionOf<'custom'> | undefined;
        const el = s?.data.elements.find((x) => x.id === elementId);
        if (el) Object.assign(el.box, patch);
      }, `drag-${elementId}`),
    [update],
  );

  const dev = DEVICES[device];

  return (
    <div className="flex h-full min-h-0">
      <aside className="ed-scroll hidden w-[270px] shrink-0 overflow-y-auto border-r border-stone-200 bg-white lg:block">
        <SectionsPanel />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-[#f1ece9]">
        <div className="flex items-center gap-2 border-b border-stone-200 bg-white/70 px-3 py-2">
          <button className="ed-btn !px-2.5" onClick={undo} disabled={!canUndo} title="Hoàn tác (Ctrl/⌘+Z)">
            ↶
          </button>
          <button className="ed-btn !px-2.5" onClick={redo} disabled={!canRedo} title="Làm lại (Ctrl/⌘+Shift+Z)">
            ↷
          </button>
          <div className="mx-auto flex rounded-[10px] bg-stone-100 p-1">
            {(Object.keys(DEVICES) as Device[]).map((d) => (
              <button key={d} onClick={() => setDevice(d)} className={`rounded-[8px] px-3 py-1 text-[12px] ${device === d ? 'bg-white font-medium shadow-sm' : 'text-stone-500'}`}>
                {DEVICES[d].label}
              </button>
            ))}
          </div>
          <span className="hidden text-[11px] tabular-nums text-stone-400 sm:inline">{Math.round(scale * 100)}%</span>
          <button className="ed-btn" onClick={() => setPreview(true)}>
            ▶ Xem trước
          </button>
        </div>
        <div ref={areaRef} className="ed-scroll relative min-h-0 flex-1 overflow-auto px-4 py-5">
          <div
            className="mx-auto overflow-hidden rounded-[18px] bg-white shadow-[0_20px_60px_-30px_rgba(60,40,30,.45)]"
            style={{ width: dev.w, zoom: scale } as CSSProperties}
          >
            <Invitation
              config={config}
              mode="editor"
              forceWide={dev.w >= 768}
              canSubmit={false}
              submitBlockedReason="Form chỉ gửi thật trên trang công khai."
              selection={selection}
              onSelect={onSelect}
              onPatchLayer={onPatchLayer}
              onPatchElementBox={onPatchElementBox}
            />
          </div>
        </div>
        {/* thanh dưới cho mobile */}
        <div className="flex gap-2 border-t border-stone-200 bg-white p-2 lg:hidden" style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}>
          <button className="ed-btn flex-1" onClick={() => setSheet('sections')}>
            ☰ Sections
          </button>
          <button className="ed-btn flex-1" onClick={() => setSheet('props')}>
            ✎ Thuộc tính
          </button>
        </div>
      </div>

      <aside className="ed-scroll hidden w-[340px] shrink-0 overflow-y-auto border-l border-stone-200 bg-white lg:block">
        <PropertiesPanel />
      </aside>

      {sheet && (
        <div className="fixed inset-0 z-[150] lg:hidden" onClick={() => setSheet(null)}>
          <div className="absolute inset-0 bg-black/25" />
          <div
            className="ed-scroll absolute inset-x-0 bottom-0 max-h-[78svh] overflow-y-auto rounded-t-[22px] bg-white shadow-2xl"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-20 flex items-center justify-between bg-white px-4 pb-1 pt-3">
              <span className="mx-auto h-1 w-10 rounded-full bg-stone-200" />
              <button className="absolute right-3 top-2 rounded-full px-2 py-1 text-stone-400" onClick={() => setSheet(null)}>
                ✕
              </button>
            </div>
            {sheet === 'sections' ? <SectionsPanel onPicked={() => setSheet('props')} /> : <PropertiesPanel />}
          </div>
        </div>
      )}
      {preview && <FullPreview onClose={() => setPreview(false)} />}
    </div>
  );
}
