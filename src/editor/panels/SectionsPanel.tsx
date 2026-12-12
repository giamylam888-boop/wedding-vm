import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useEffect, useState } from 'react';
import type { Section, SectionType } from '../../config/types';
import { ALL_SECTION_TYPES, newSection, sectionLabel } from '../../config/defaults';
import { deepClone, reassignIds, uid } from '../../lib/id';
import { deleteTemplate, listTemplates, saveTemplate, type TemplateRow } from '../../lib/api';
import { useEditor } from '../EditorContext';

function Row({ s, active, onSelect }: { s: Section; active: boolean; onSelect: () => void }) {
  const { update, wedding, toast } = useEditor();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.id });
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const idx = (c: { sections: Section[] }) => c.sections.findIndex((x) => x.id === s.id);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
      className={`group relative flex items-center gap-1.5 rounded-xl border px-2 py-2 text-[13px] ${active ? 'border-rose-300 bg-rose-50/70' : 'border-transparent hover:bg-stone-50'}`}
    >
      <button className="cursor-grab touch-none px-1 text-stone-300 active:cursor-grabbing" {...attributes} {...listeners} aria-label="Kéo để sắp xếp">
        ⋮⋮
      </button>
      {renaming ? (
        <input
          className="ed-input !py-1"
          autoFocus
          defaultValue={s.name}
          onBlur={(e) => {
            const v = e.target.value.trim();
            if (v) update((c) => void (c.sections[idx(c)].name = v));
            setRenaming(false);
          }}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      ) : (
        <button className={`flex-1 truncate text-left ${s.hidden ? 'text-stone-400 line-through' : 'text-stone-700'}`} onClick={onSelect} onDoubleClick={() => setRenaming(true)}>
          {s.name}
          <span className="ml-1.5 text-[10px] text-stone-400">{sectionLabel(s.type) !== s.name ? sectionLabel(s.type) : ''}</span>
        </button>
      )}
      <button
        className="rounded p-1 text-[12px] text-stone-400 hover:bg-white"
        title={s.hidden ? 'Hiện section' : 'Ẩn section'}
        onClick={() => update((c) => void (c.sections[idx(c)].hidden = !s.hidden))}
      >
        {s.hidden ? '◌' : '◉'}
      </button>
      <button className="rounded p-1 text-stone-400 hover:bg-white" onClick={() => setMenu((v) => !v)} aria-label="Tùy chọn">
        ⋯
      </button>
      {menu && (
        <div className="absolute right-1 top-full z-30 mt-1 w-48 overflow-hidden rounded-xl border border-stone-200 bg-white py-1 text-[13px] shadow-xl" onMouseLeave={() => setMenu(false)}>
          {[
            ['Đổi tên', () => setRenaming(true)],
            [
              'Nhân bản',
              () =>
                update((c) => {
                  const i = idx(c);
                  const copy = reassignIds(deepClone(c.sections[i]));
                  copy.id = uid('s');
                  copy.name = `${s.name} (bản sao)`;
                  c.sections.splice(i + 1, 0, copy);
                }),
            ],
            [
              'Chèn quote bên dưới',
              () =>
                update((c) => {
                  c.sections.splice(idx(c) + 1, 0, newSection('quote'));
                }),
            ],
            [
              'Lưu thành mẫu',
              async () => {
                const name = prompt('Tên mẫu section:', s.name);
                if (!name) return;
                try {
                  await saveTemplate(wedding.id, name, s);
                  toast('Đã lưu mẫu section');
                  window.dispatchEvent(new Event('templates-changed'));
                } catch (e) {
                  toast((e as Error).message, 'error');
                }
              },
            ],
            [
              'Đặt lại mặc định',
              () => {
                if (!confirm(`Đặt lại "${s.name}" về nội dung mặc định?`)) return;
                update((c) => {
                  const fresh = newSection(s.type, s.name);
                  c.sections[idx(c)] = { ...fresh, id: s.id } as Section;
                });
              },
            ],
            [
              'Xóa section',
              () => {
                if (!confirm(`Xóa section "${s.name}"? (Có thể hoàn tác bằng Ctrl/⌘+Z)`)) return;
                update((c) => void c.sections.splice(idx(c), 1));
              },
            ],
          ].map(([label, fn]) => (
            <button
              key={label as string}
              className={`block w-full px-3 py-2 text-left hover:bg-stone-50 ${label === 'Xóa section' ? 'text-rose-500' : ''}`}
              onClick={() => {
                setMenu(false);
                void (fn as () => void)();
              }}
            >
              {label as string}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SectionsPanel({ onPicked }: { onPicked?: () => void }) {
  const { config, update, selection, setSelection, wedding, toast } = useEditor();
  const [adding, setAdding] = useState(false);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    const load = () => listTemplates(wedding.id).then(setTemplates).catch(() => undefined);
    load();
    window.addEventListener('templates-changed', load);
    return () => window.removeEventListener('templates-changed', load);
  }, [wedding.id]);

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    update((c) => {
      const from = c.sections.findIndex((s) => s.id === e.active.id);
      const to = c.sections.findIndex((s) => s.id === e.over!.id);
      c.sections = arrayMove(c.sections, from, to);
    });
  };

  const insert = (sec: Section) => {
    update((c) => {
      const i = c.sections.findIndex((s) => s.id === selection.sectionId);
      c.sections.splice(i >= 0 ? i + 1 : c.sections.length, 0, sec);
    });
    setSelection({ sectionId: sec.id });
    setAdding(false);
    setTimeout(() => document.getElementById(`sec-${sec.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  };

  const select = (id: string) => {
    setSelection({ sectionId: id });
    onPicked?.();
    setTimeout(() => document.getElementById(id === 'envelope' ? 'inv-root' : `sec-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  return (
    <div className="p-3">
      <div className="mb-2 space-y-1">
        <button
          className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] ${selection.sectionId === 'global' ? 'bg-rose-50 text-stone-800' : 'text-stone-600 hover:bg-stone-50'}`}
          onClick={() => {
            setSelection({ sectionId: 'global' });
            onPicked?.();
          }}
        >
          🎨 Giao diện chung (màu, font, hiệu ứng)
        </button>
        <button
          className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] ${selection.sectionId === 'envelope' ? 'bg-rose-50 text-stone-800' : 'text-stone-600 hover:bg-stone-50'}`}
          onClick={() => select('envelope')}
        >
          ✉️ 00 · Phong thư {config.envelope.enabled ? '' : '(tắt)'}
        </button>
      </div>
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">Sections</span>
        <button className="ed-btn !px-2 !py-1 !text-[12px]" onClick={() => setAdding((v) => !v)}>
          ＋ Thêm
        </button>
      </div>
      {adding && (
        <div className="mb-3 rounded-xl border border-stone-200 bg-white p-2 shadow-sm">
          <p className="px-1 pb-1 text-[11px] text-stone-400">Thêm sau section đang chọn</p>
          <div className="grid grid-cols-2 gap-1">
            {ALL_SECTION_TYPES.map((t: SectionType) => (
              <button key={t} className="rounded-lg px-2 py-1.5 text-left text-[12px] text-stone-600 hover:bg-stone-50" onClick={() => insert(newSection(t))}>
                {sectionLabel(t)}
              </button>
            ))}
          </div>
          {templates.length > 0 && (
            <>
              <p className="mt-2 px-1 pb-1 text-[11px] text-stone-400">Mẫu đã lưu</p>
              {templates.map((t) => (
                <div key={t.id} className="flex items-center gap-1">
                  <button
                    className="flex-1 rounded-lg px-2 py-1.5 text-left text-[12px] text-stone-600 hover:bg-stone-50"
                    onClick={() => insert({ ...reassignIds(deepClone(t.section)), id: uid('s'), name: t.name } as Section)}
                  >
                    ★ {t.name}
                  </button>
                  <button
                    className="px-1 text-[11px] text-rose-400"
                    onClick={async () => {
                      if (!confirm('Xóa mẫu này?')) return;
                      await deleteTemplate(t.id).catch((e) => toast(e.message, 'error'));
                      setTemplates((x) => x.filter((y) => y.id !== t.id));
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={config.sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-0.5">
            {config.sections.map((s) => (
              <Row key={s.id} s={s} active={selection.sectionId === s.id} onSelect={() => select(s.id)} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <p className="mt-3 px-1 text-[11px] leading-snug text-stone-400">Kéo ⋮⋮ để đổi thứ tự · bấm đúp để đổi tên · ◉ ẩn/hiện.</p>
    </div>
  );
}
