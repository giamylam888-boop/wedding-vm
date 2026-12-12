import { useState } from 'react';
import type { CanvasElement, ElementType, SectionOf, TimelineIconName } from '../../config/types';
import { ELEMENT_LABELS, newElement } from '../../config/defaults';
import { deepClone, uid } from '../../lib/id';
import { TIMEZONES } from '../../lib/time';
import { FLOWER_VARIANTS } from '../../components/art/Flowers';
import { TIMELINE_ICON_LABELS } from '../../components/art/Icons';
import { ColorInput, Field, Group, ImageField, MoveButtons, Num, Segmented, Select, Text, TextFieldEditor } from '../fields';
import { useEditor } from '../EditorContext';
import { AlbumPhotosEditor, SortableList, TimelineItemsEditor } from './ContentPanel';

const TYPES = Object.keys(ELEMENT_LABELS) as ElementType[];

function ElementProps({ el, patch }: { el: CanvasElement; patch: (mut: (e: CanvasElement) => void, g?: string) => void }) {
  const { pickMedia } = useEditor();
  const b = el.box;
  return (
    <>
      <Group title={`Nội dung · ${ELEMENT_LABELS[el.type]}`}>
        {el.text && <TextFieldEditor label="Văn bản" value={el.text} onChange={(t) => patch((e) => void (e.text = t), 'txt')} multiline={el.type === 'paragraph'} />}
        {el.type === 'image' && (
          <>
            <ImageField label="Ảnh" value={el.image} onChange={(img) => patch((e) => void (e.image = img))} />
            <Field label="Khung ảnh">
              <Segmented value={(el.variant as 'rounded') || 'rounded'} onChange={(v) => patch((e) => void (e.variant = v))} options={[{ value: 'rounded', label: 'Bo góc' }, { value: 'arch', label: 'Vòm' }, { value: 'circle', label: 'Tròn' }, { value: 'square', label: 'Vuông' }]} />
            </Field>
          </>
        )}
        {el.type === 'album' && <AlbumPhotosEditor photos={el.images || []} onChange={(p, g) => patch((e) => void (e.images = p), g)} />}
        {el.type === 'button' && (
          <Field label="Liên kết (URL)" hint="Bắt đầu bằng https:// hoặc #sec-… để cuộn tới section">
            <Text value={el.href || ''} onChange={(v) => patch((e) => void (e.href = v.trim()), 'href')} />
          </Field>
        )}
        {el.type === 'divider' && (
          <Select value={el.variant || 'floral'} onChange={(v) => patch((e) => void (e.variant = v))} options={[{ value: 'floral', label: 'Hoa' }, { value: 'heart', label: 'Trái tim' }, { value: 'line', label: 'Đường mảnh' }, { value: 'dots', label: 'Ba chấm' }]} />
        )}
        {(el.type === 'flower' || el.type === 'illustration') && (
          <>
            <Field label="Hình">
              <Select value={el.variant || 'peony'} onChange={(v) => patch((e) => void (e.variant = v))} options={FLOWER_VARIANTS.map((f) => ({ value: f.id, label: f.label }))} />
            </Field>
            <Field label="Màu">
              <ColorInput value={el.color} onChange={(v) => patch((e) => void (e.color = v || undefined))} />
            </Field>
          </>
        )}
        {el.type === 'icon' && (
          <>
            <Field label="Icon">
              <Select value={el.variant || 'heart'} onChange={(v) => patch((e) => void (e.variant = v))} options={(Object.keys(TIMELINE_ICON_LABELS) as TimelineIconName[]).map((k) => ({ value: k, label: TIMELINE_ICON_LABELS[k] }))} />
            </Field>
            <Field label="Màu">
              <ColorInput value={el.color} onChange={(v) => patch((e) => void (e.color = v || undefined))} />
            </Field>
          </>
        )}
        {(el.type === 'countdown' || el.type === 'calendar') && (
          <>
            <Field label={el.type === 'countdown' ? 'Ngày giờ mục tiêu' : 'Ngày đánh dấu'}>
              <input
                className="ed-input"
                type={el.type === 'countdown' ? 'datetime-local' : 'date'}
                value={el.date || ''}
                onChange={(ev) => patch((e) => void (e.date = ev.target.value))}
              />
            </Field>
            {el.type === 'countdown' && (
              <Field label="Múi giờ">
                <Select value={el.timezone || 'Asia/Ho_Chi_Minh'} onChange={(v) => patch((e) => void (e.timezone = v))} options={TIMEZONES.map((t) => ({ value: t, label: t }))} />
              </Field>
            )}
          </>
        )}
        {el.type === 'timeline' && <TimelineItemsEditor items={el.items || []} onChange={(items, g) => patch((e) => void (e.items = items), g)} />}
        {el.type === 'map' && (
          <>
            <Field label="Địa chỉ / tên địa điểm">
              <Text value={el.address || ''} onChange={(v) => patch((e) => void (e.address = v), 'addr')} />
            </Field>
            <Field label="Chiều cao">
              <Num value={el.height || 280} min={160} max={600} unit="px" onChange={(v) => patch((e) => void (e.height = v), 'mh')} />
            </Field>
          </>
        )}
        {el.type === 'qr' && (
          <Field label="Nội dung QR (link, text…)">
            <Text value={el.qrText || ''} onChange={(v) => patch((e) => void (e.qrText = v), 'qr')} />
          </Field>
        )}
        {el.type === 'audio' && (
          <button
            className="ed-btn w-full"
            onClick={async () => {
              const r = await pickMedia({ kind: 'audio', accept: 'audio' });
              if (r?.[0]) patch((e) => void (e.audioUrl = r[0].url));
            }}
          >
            {el.audioUrl ? 'Đổi file âm thanh' : 'Chọn file âm thanh'}
          </button>
        )}
        {el.type === 'spacer' && (
          <Field label="Chiều cao">
            <Num value={el.height || 40} min={4} max={300} unit="px" onChange={(v) => patch((e) => void (e.height = v), 'sp')} />
          </Field>
        )}
        {(el.type === 'rsvp' || el.type === 'guestbook') && <p className="text-[12px] text-stone-500">Dùng nội dung mặc định. Để tùy chỉnh chi tiết, hãy dùng section “{el.type === 'rsvp' ? 'Xác nhận tham dự' : 'Lời chúc'}”.</p>}
      </Group>
      <Group title="Kích thước & vị trí">
        <Field label="Chiều rộng">
          <Num value={b.width} min={10} max={100} unit="%" onChange={(v) => patch((e) => void (e.box.width = v), 'w')} />
        </Field>
        <Field label="Căn chỉnh">
          <Segmented value={b.align} onChange={(v) => patch((e) => void (e.box.align = v))} options={[{ value: 'left', label: 'Trái' }, { value: 'center', label: 'Giữa' }, { value: 'right', label: 'Phải' }]} />
        </Field>
        <Field label="Xoay">
          <Num value={b.rotate} min={-180} max={180} unit="°" onChange={(v) => patch((e) => void (e.box.rotate = v), 'r')} />
        </Field>
        <Field label="Độ trong suốt">
          <Num value={Math.round(b.opacity * 100)} min={5} max={100} unit="%" onChange={(v) => patch((e) => void (e.box.opacity = v / 100), 'o')} />
        </Field>
        <Field label="Khoảng cách trên/dưới">
          <Num value={b.marginY} min={0} max={120} unit="px" onChange={(v) => patch((e) => void (e.box.marginY = v), 'm')} />
        </Field>
        <Field label="Thứ tự lớp (z-index)">
          <Num value={b.zIndex ?? 0} min={0} max={20} onChange={(v) => patch((e) => void (e.box.zIndex = v || undefined), 'z')} />
        </Field>
        <div className="flex items-center justify-between text-[12px] text-stone-500">
          <span>
            Dịch chuyển: {b.offsetX}px, {b.offsetY}px
          </span>
          <button className="underline" onClick={() => patch((e) => void ((e.box.offsetX = 0), (e.box.offsetY = 0)))}>
            Về vị trí gốc
          </button>
        </div>
        <p className="mt-1 text-[11px] text-stone-400">Kéo trực tiếp thành phần trên bản xem trước để dịch chuyển (trừ khi đã khóa).</p>
      </Group>
    </>
  );
}

export function ElementsEditor({ section }: { section: SectionOf<'custom'> }) {
  const { update, selection, setSelection } = useEditor();
  const [adding, setAdding] = useState(false);
  const els = section.data.elements;
  const mutate = (fn: (els: CanvasElement[]) => CanvasElement[] | void, group?: string) =>
    update((c) => {
      const s = c.sections.find((x) => x.id === section.id) as SectionOf<'custom'> | undefined;
      if (!s) return;
      const r = fn(s.data.elements);
      if (r) s.data.elements = r;
    }, group ? `${section.id}:${group}` : undefined);

  const selected = els.find((e) => e.id === selection.elementId);

  return (
    <>
      <Group
        title={`Thành phần (${els.length})`}
        right={
          <button className="ed-btn !px-2 !py-1 !text-[11px]" onClick={() => setAdding((v) => !v)}>
            ＋ Thêm
          </button>
        }
      >
        {adding && (
          <div className="mb-2 grid grid-cols-2 gap-1 rounded-xl border border-stone-200 p-2">
            {TYPES.map((t) => (
              <button
                key={t}
                className="rounded-lg px-2 py-1.5 text-left text-[12px] text-stone-600 hover:bg-stone-50"
                onClick={() => {
                  const el = newElement(t);
                  mutate((list) => void list.push(el));
                  setSelection({ sectionId: section.id, elementId: el.id });
                  setAdding(false);
                }}
              >
                {ELEMENT_LABELS[t]}
              </button>
            ))}
          </div>
        )}
        <SortableList
          items={els}
          onReorder={(next) => mutate(() => next)}
          render={(el, i, handle) => (
            <div
              className={`flex items-center gap-1 rounded-lg border px-1.5 py-1.5 text-[12px] ${selection.elementId === el.id ? 'border-rose-300 bg-rose-50/60' : 'border-stone-200'}`}
              onClick={() => setSelection({ sectionId: section.id, elementId: el.id })}
            >
              {handle}
              <span className={`flex-1 truncate ${el.box.hidden ? 'text-stone-400 line-through' : 'text-stone-700'}`}>
                {ELEMENT_LABELS[el.type]}
                {el.text?.text ? ` · ${el.text.text.slice(0, 18)}` : ''}
              </span>
              <button title="Khóa vị trí" className="px-0.5" onClick={(e) => { e.stopPropagation(); mutate((l) => void (l[i].box.locked = !el.box.locked)); }}>
                {el.box.locked ? '🔒' : '🔓'}
              </button>
              <button title="Ẩn/hiện" className="px-0.5 text-stone-400" onClick={(e) => { e.stopPropagation(); mutate((l) => void (l[i].box.hidden = !el.box.hidden)); }}>
                {el.box.hidden ? '◌' : '◉'}
              </button>
              <button
                title="Nhân bản"
                className="px-0.5 text-stone-400"
                onClick={(e) => {
                  e.stopPropagation();
                  mutate((l) => void l.splice(i + 1, 0, { ...deepClone(el), id: uid('e') }));
                }}
              >
                ⧉
              </button>
              <MoveButtons onRemove={() => mutate((l) => void l.splice(i, 1))} />
            </div>
          )}
        />
      </Group>
      {selected ? (
        <ElementProps
          key={selected.id}
          el={selected}
          patch={(fn, g) =>
            mutate((l) => {
              const e = l.find((x) => x.id === selected.id);
              if (e) fn(e);
            }, g ? `${selected.id}:${g}` : undefined)
          }
        />
      ) : (
        <p className="py-4 text-center text-[12px] text-stone-400">Chọn một thành phần để chỉnh sửa.</p>
      )}
    </>
  );
}
