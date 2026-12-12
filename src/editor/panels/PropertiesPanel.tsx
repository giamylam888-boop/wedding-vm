import { useState } from 'react';
import { sectionLabel } from '../../config/defaults';
import { useEditor } from '../EditorContext';
import { Segmented } from '../fields';
import { ContentPanel } from './ContentPanel';
import { EnvelopePanel, GlobalPanel } from './GlobalPanel';
import { StylePanel } from './StylePanel';

export function PropertiesPanel() {
  const { config, selection, update } = useEditor();
  const [tab, setTab] = useState<'content' | 'style'>('content');
  const sid = selection.sectionId;

  if (!sid || sid === 'global') {
    return (
      <div className="px-4 pb-10">
        <h3 className="pt-4 text-[15px] font-semibold text-stone-700">Giao diện chung</h3>
        <GlobalPanel />
      </div>
    );
  }
  if (sid === 'envelope') {
    return (
      <div className="px-4 pb-10">
        <h3 className="pt-4 text-[15px] font-semibold text-stone-700">00 · Phong thư tương tác</h3>
        <EnvelopePanel />
      </div>
    );
  }
  const section = config.sections.find((s) => s.id === sid);
  if (!section) return <p className="p-6 text-center text-sm text-stone-400">Chọn một section để chỉnh sửa.</p>;

  return (
    <div className="px-4 pb-10">
      <div className="sticky top-0 z-10 -mx-4 bg-white/95 px-4 pb-3 pt-4 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[15px] font-semibold text-stone-700">{section.name}</h3>
            <p className="text-[11px] text-stone-400">{sectionLabel(section.type)}</p>
          </div>
          <button
            className="ed-btn !px-2 !py-1 !text-[12px]"
            onClick={() => update((c) => void (c.sections.find((s) => s.id === sid)!.hidden = !section.hidden))}
          >
            {section.hidden ? '◌ Đang ẩn' : '◉ Đang hiện'}
          </button>
        </div>
        <div className="mt-3">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'content', label: 'Nội dung' },
              { value: 'style', label: 'Kiểu dáng' },
            ]}
          />
        </div>
      </div>
      {tab === 'content' ? (
        <ContentPanel section={section} />
      ) : (
        <StylePanel
          value={section.style}
          onChange={(style) =>
            update((c) => {
              const s = c.sections.find((x) => x.id === sid);
              if (s) s.style = style;
            }, `${sid}:style`)
          }
        />
      )}
    </div>
  );
}
