import { DndContext, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ReactNode } from 'react';
import type {
  AlbumData,
  AlbumPhoto,
  CountdownData,
  CoupleData,
  EventsData,
  GiftData,
  HeroData,
  Person,
  QuoteData,
  RsvpData,
  Section,
  ThankYouData,
  TimelineData,
  TimelineIconName,
  TimelineItem,
  WishesData,
} from '../../config/types';
import { defaultEvent, STYLE_PRESETS, tf } from '../../config/defaults';
import { uid } from '../../lib/id';
import { lunarText } from '../../lib/lunar';
import { TIMEZONES, weekdayVi } from '../../lib/time';
import { HandIcon, TIMELINE_ICON_LABELS } from '../../components/art/Icons';
import { Field, Group, ImageField, MoveButtons, moveItem, Num, Segmented, Select, Text, TextFieldEditor, TextStyleEditor, Toggle } from '../fields';
import { useEditor } from '../EditorContext';
import { ElementsEditor } from './ElementsPanel';

type Setter<D> = (mut: (d: D) => void, group?: string) => void;

// ---------------- Sortable helper ----------------
function SortableItem({ id, children }: { id: string; children: (handle: ReactNode) => ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button className="cursor-grab touch-none px-1 text-stone-300" {...attributes} {...listeners} aria-label="Kéo để sắp xếp">
      ⋮⋮
    </button>
  );
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1, zIndex: isDragging ? 10 : undefined, position: 'relative' }}>
      {children(handle)}
    </div>
  );
}
export function SortableList<T extends { id: string }>({ items, onReorder, grid, render }: { items: T[]; onReorder: (items: T[]) => void; grid?: boolean; render: (item: T, i: number, handle: ReactNode) => ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }));
  const onEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((x) => x.id === e.active.id);
    const to = items.findIndex((x) => x.id === e.over!.id);
    onReorder(arrayMove(items, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>
        <div className={grid ? 'grid grid-cols-3 gap-2' : 'space-y-2'}>
          {items.map((it, i) => (
            <SortableItem key={it.id} id={it.id}>
              {(h) => render(it, i, h)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

// ---------------- HERO ----------------
function HeroPanel({ d, set }: { d: HeroData; set: Setter<HeroData> }) {
  const { selection, setSelection } = useEditor();
  return (
    <>
      <Group title="Ảnh bìa">
        <ImageField label="Ảnh cô dâu chú rể (tự tải lên)" value={d.image} onChange={(image) => set((x) => void (x.image = image))} />
        <Field label="Chiều cao">
          <Num value={d.heightVh} min={50} max={110} unit="vh" onChange={(v) => set((x) => void (x.heightVh = v), 'hero-h')} />
        </Field>
        <Field label="Hòa tan cạnh dưới vào nền" hint="Làm mềm phần cuối ảnh, không để lộ cạnh cứng">
          <Num value={d.fadeBottom} min={0} max={70} unit="%" onChange={(v) => set((x) => void (x.fadeBottom = v), 'hero-f')} />
        </Field>
        <Toggle label="Làm mềm hai cạnh trái/phải" checked={d.fadeEdges} onChange={(v) => set((x) => void (x.fadeEdges = v))} />
        <Field label="Lớp phủ màu">
          <div className="flex items-center gap-2">
            <input type="color" className="h-8 w-10 rounded border border-stone-200" value={d.overlayColor} onChange={(e) => set((x) => void (x.overlayColor = e.target.value), 'hero-oc')} />
            <Num value={Math.round(d.overlayOpacity * 100)} min={0} max={80} unit="%" onChange={(v) => set((x) => void (x.overlayOpacity = v / 100), 'hero-o')} />
          </div>
        </Field>
      </Group>
      <Group
        title="Các lớp chữ trên ảnh"
        right={
          <button className="ed-btn !px-2 !py-1 !text-[11px]" onClick={() => set((x) => void x.layers.push({ id: uid(), field: tf('Dòng chữ mới', STYLE_PRESETS.serif(22, { color: '#FFFFFF' })), x: 50, y: 50 }))}>
            ＋ Lớp chữ
          </button>
        }
      >
        <p className="mb-2 text-[11px] text-stone-400">Kéo trực tiếp lớp chữ trên bản xem trước để đổi vị trí (vị trí mobile và desktop lưu riêng). Thứ tự dưới đây = thứ tự lớp hiển thị.</p>
        <SortableList
          items={d.layers}
          onReorder={(layers) => set((x) => void (x.layers = layers))}
          render={(l, i, handle) => (
            <div className={`rounded-xl border p-2 ${selection.layerId === l.id ? 'border-rose-300 bg-rose-50/50' : 'border-stone-200'}`} onClick={() => setSelection({ ...selection, layerId: l.id, elementId: undefined })}>
              <div className="mb-1 flex items-center gap-1">
                {handle}
                <span className="flex-1 truncate text-[12px] text-stone-500">Lớp {i + 1}</span>
                <button className="rounded px-1.5 text-[11px] text-stone-500 hover:bg-stone-100" onClick={() => set((x) => void (x.layers[i].locked = !l.locked))}>
                  {l.locked ? '🔒' : '🔓'}
                </button>
                <MoveButtons onRemove={() => set((x) => void x.layers.splice(i, 1))} />
              </div>
              <TextFieldEditor label="Nội dung" value={l.field} onChange={(field) => set((x) => void (x.layers[i].field = field), `hl-${l.id}`)} multiline />
              <div className="grid grid-cols-2 gap-2">
                <Field label="Ngang (%)">
                  <input className="ed-input" type="number" value={l.x} onChange={(e) => set((x) => void (x.layers[i].x = Number(e.target.value)), `hlx-${l.id}`)} />
                </Field>
                <Field label="Dọc (%)">
                  <input className="ed-input" type="number" value={l.y} onChange={(e) => set((x) => void (x.layers[i].y = Number(e.target.value)), `hly-${l.id}`)} />
                </Field>
              </div>
              <Field label="Độ rộng tối đa (%)">
                <Num value={l.maxWidth ?? 0} min={0} max={100} onChange={(v) => set((x) => void (x.layers[i].maxWidth = v || undefined), `hlw-${l.id}`)} />
              </Field>
              {l.xMobile !== undefined && (
                <button className="text-[11px] text-stone-500 underline" onClick={() => set((x) => void ((x.layers[i].xMobile = undefined), (x.layers[i].yMobile = undefined)))}>
                  Dùng chung vị trí desktop cho mobile
                </button>
              )}
            </div>
          )}
        />
      </Group>
    </>
  );
}

// ---------------- COUPLE ----------------
function PersonEditor({ p, set, label }: { p: Person; set: (mut: (p: Person) => void, g?: string) => void; label: string }) {
  return (
    <Group title={label}>
      <ImageField label="Ảnh chân dung" value={p.photo} onChange={(photo) => set((x) => void (x.photo = photo))} kind="portrait" />
      <TextFieldEditor label="Vai trò" value={p.role} onChange={(v) => set((x) => void (x.role = v), `${label}-r`)} />
      <TextFieldEditor label="Tên đầy đủ" value={p.fullName} onChange={(v) => set((x) => void (x.fullName = v), `${label}-n`)} />
      <TextFieldEditor label="Tên gọi thân mật" value={p.nickname} onChange={(v) => set((x) => void (x.nickname = v), `${label}-k`)} />
      <TextFieldEditor label="Thông tin gia đình (tùy chọn)" value={p.family} onChange={(v) => set((x) => void (x.family = v), `${label}-f`)} multiline hint="VD: Con ông … & bà …" />
      <TextFieldEditor label="Lời giới thiệu ngắn (tùy chọn)" value={p.intro} onChange={(v) => set((x) => void (x.intro = v), `${label}-i`)} multiline />
    </Group>
  );
}
function CouplePanel({ d, set }: { d: CoupleData; set: Setter<CoupleData> }) {
  return (
    <>
      <Group title="Bố cục">
        <Select
          value={d.layout}
          onChange={(layout) => set((x) => void (x.layout = layout))}
          options={[
            { value: 'side', label: 'Hai ảnh song song' },
            { value: 'alternate', label: 'Ảnh xen kẽ' },
            { value: 'polaroid', label: 'Polaroid' },
            { value: 'editorial', label: 'Editorial Portrait' },
            { value: 'arch', label: 'Ảnh hình vòm' },
            { value: 'floral', label: 'Ảnh với viền hoa màu nước' },
          ]}
        />
        <div className="mt-2">
          <Toggle label="Chú rể hiển thị trước" checked={d.groomFirst} onChange={(v) => set((x) => void (x.groomFirst = v))} />
        </div>
        <TextFieldEditor label="Tiêu đề" value={d.title} onChange={(v) => set((x) => void (x.title = v), 'c-t')} />
        <TextFieldEditor label="Ký tự nối" value={d.connector} onChange={(v) => set((x) => void (x.connector = v), 'c-c')} />
      </Group>
      <PersonEditor label="Cô dâu" p={d.bride} set={(m, g) => set((x) => m(x.bride), g)} />
      <PersonEditor label="Chú rể" p={d.groom} set={(m, g) => set((x) => m(x.groom), g)} />
    </>
  );
}

// ---------------- EVENTS ----------------
function EventsPanel({ d, set }: { d: EventsData; set: Setter<EventsData> }) {
  return (
    <>
      <Group title="Tiêu đề">
        <TextFieldEditor label="Tiêu đề" value={d.title} onChange={(v) => set((x) => void (x.title = v), 'e-t')} />
        <TextFieldEditor label="Dòng phụ" value={d.subtitle} onChange={(v) => set((x) => void (x.subtitle = v), 'e-s')} multiline />
      </Group>
      {d.events.map((ev, i) => (
        <Group
          key={ev.id}
          title={`Sự kiện ${i + 1}: ${ev.name.text}`}
          defaultOpen={i === 0}
          right={
            <MoveButtons
              onUp={i > 0 ? () => set((x) => void (x.events = moveItem(x.events, i, i - 1))) : undefined}
              onDown={i < d.events.length - 1 ? () => set((x) => void (x.events = moveItem(x.events, i, i + 1))) : undefined}
              onRemove={d.events.length > 1 ? () => confirm('Xóa sự kiện này?') && set((x) => void x.events.splice(i, 1)) : undefined}
            />
          }
        >
          <TextFieldEditor label="Tên buổi lễ" value={ev.name} onChange={(v) => set((x) => void (x.events[i].name = v), `ev-n${i}`)} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Ngày dương lịch">
              <input className="ed-input" type="date" value={ev.date} onChange={(e) => set((x) => void (x.events[i].date = e.target.value))} />
            </Field>
            <Field label="Thứ (trống = tự động)">
              <input className="ed-input" value={ev.weekday.text} placeholder={weekdayVi(ev.date)} onChange={(e) => set((x) => void (x.events[i].weekday.text = e.target.value), `ev-w${i}`)} />
            </Field>
            <Field label="Giờ đón khách">
              <input className="ed-input" type="time" value={ev.welcomeTime} onChange={(e) => set((x) => void (x.events[i].welcomeTime = e.target.value))} />
            </Field>
            <Field label="Giờ khai tiệc">
              <input className="ed-input" type="time" value={ev.partyTime} onChange={(e) => set((x) => void (x.events[i].partyTime = e.target.value))} />
            </Field>
          </div>
          <TextFieldEditor label="Ngày âm lịch (tùy chọn)" value={ev.lunar} onChange={(v) => set((x) => void (x.events[i].lunar = v), `ev-l${i}`)} />
          <button className="ed-btn mb-3 w-full" onClick={() => set((x) => void (x.events[i].lunar.text = lunarText(ev.date)))}>
            Tự tính ngày âm lịch từ ngày dương
          </button>
          <TextFieldEditor label="Tên nhà hàng / địa điểm" value={ev.venueName} onChange={(v) => set((x) => void (x.events[i].venueName = v), `ev-v${i}`)} />
          <TextFieldEditor label="Tên sảnh" value={ev.hall} onChange={(v) => set((x) => void (x.events[i].hall = v), `ev-h${i}`)} />
          <TextFieldEditor label="Địa chỉ đầy đủ" value={ev.address} onChange={(v) => set((x) => void (x.events[i].address = v), `ev-a${i}`)} multiline />
          <Field label="Google Maps URL" hint="Dán link chia sẻ từ Google Maps. Để trống = tự tìm theo tên + địa chỉ.">
            <Text value={ev.mapUrl} onChange={(v) => set((x) => void (x.events[i].mapUrl = v.trim()), `ev-m${i}`)} placeholder="https://maps.app.goo.gl/…" />
          </Field>
          <Toggle label="Hiển thị bản đồ nhúng khi bấm “Xem bản đồ”" checked={ev.showMapEmbed} onChange={(v) => set((x) => void (x.events[i].showMapEmbed = v))} />
          <TextFieldEditor label="Hướng dẫn gửi xe / di chuyển" value={ev.directions} onChange={(v) => set((x) => void (x.events[i].directions = v), `ev-d${i}`)} multiline />
          <ImageField label="Hình ảnh địa điểm" value={ev.image} onChange={(image) => set((x) => void (x.events[i].image = image))} kind="venue" />
          <Field label="Thời lượng (để thêm vào lịch)">
            <Num value={ev.durationHours} min={1} max={12} unit="h" onChange={(v) => set((x) => void (x.events[i].durationHours = v))} />
          </Field>
        </Group>
      ))}
      <div className="py-3">
        <Select
          value={'' as string}
          onChange={(name) => name && set((x) => void x.events.push(defaultEvent(name)))}
          options={[
            { value: '', label: '＋ Thêm sự kiện…' },
            ...['Lễ đính hôn', 'Lễ hằng thuận', 'Lễ gia tiên', 'Lễ rước dâu', 'Lễ vu quy', 'Lễ thành hôn', 'Tiệc cưới'].map((n) => ({ value: n, label: n })),
          ]}
        />
      </div>
      <Group title="Lịch tháng" defaultOpen={false}>
        <Toggle label="Hiển thị lịch tháng (đánh dấu trái tim)" checked={d.showCalendar} onChange={(v) => set((x) => void (x.showCalendar = v))} />
        <Field label="Ngày đánh dấu">
          <input className="ed-input" type="date" value={d.calendarDate} onChange={(e) => set((x) => void (x.calendarDate = e.target.value))} />
        </Field>
        <TextFieldEditor label="Tiêu đề lịch" value={d.calendarTitle} onChange={(v) => set((x) => void (x.calendarTitle = v), 'e-ct')} />
      </Group>
      <Group title="Nhãn nút" defaultOpen={false}>
        {(Object.keys(d.labels) as (keyof EventsData['labels'])[]).map((k) => (
          <Field key={k} label={k}>
            <Text value={d.labels[k]} onChange={(v) => set((x) => void (x.labels[k] = v), `lab-${k}`)} />
          </Field>
        ))}
      </Group>
    </>
  );
}

// ---------------- COUNTDOWN ----------------
function CountdownPanel({ d, set }: { d: CountdownData; set: Setter<CountdownData> }) {
  const [date, time] = d.target.split('T');
  return (
    <>
      <Group title="Thời gian">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Ngày">
            <input className="ed-input" type="date" value={date} onChange={(e) => set((x) => void (x.target = `${e.target.value}T${time || '00:00'}`))} />
          </Field>
          <Field label="Giờ">
            <input className="ed-input" type="time" value={time || ''} onChange={(e) => set((x) => void (x.target = `${date}T${e.target.value}`))} />
          </Field>
        </div>
        <Field label="Múi giờ">
          <Select value={d.timezone} onChange={(timezone) => set((x) => void (x.timezone = timezone))} options={TIMEZONES.map((t) => ({ value: t, label: t }))} />
        </Field>
        <Field label="Layout">
          <Segmented
            value={d.layout}
            onChange={(layout) => set((x) => void (x.layout = layout))}
            options={[
              { value: 'cards', label: 'Thẻ' },
              { value: 'circles', label: 'Tròn' },
              { value: 'inline', label: 'Ngang' },
              { value: 'minimal', label: 'Tối giản' },
            ]}
          />
        </Field>
      </Group>
      <Group title="Nội dung">
        <TextFieldEditor label="Tiêu đề" value={d.title} onChange={(v) => set((x) => void (x.title = v), 'cd-t')} />
        <TextFieldEditor label="Lời nhắn" value={d.message} onChange={(v) => set((x) => void (x.message = v), 'cd-m')} multiline />
        <TextFieldEditor label="Thông điệp khi hết giờ" value={d.doneMessage} onChange={(v) => set((x) => void (x.doneMessage = v), 'cd-d')} multiline />
        <div className="grid grid-cols-4 gap-1.5">
          {(Object.keys(d.labels) as (keyof CountdownData['labels'])[]).map((k) => (
            <input key={k} className="ed-input !px-1.5 text-center" value={d.labels[k]} onChange={(e) => set((x) => void (x.labels[k] = e.target.value), `cdl-${k}`)} />
          ))}
        </div>
      </Group>
      <Group title="Font số & nhãn" defaultOpen={false}>
        <span className="ed-label">Chữ số</span>
        <TextStyleEditor value={d.numberStyle} onChange={(s) => set((x) => void (x.numberStyle = s), 'cd-ns')} />
        <span className="ed-label mt-3">Nhãn</span>
        <TextStyleEditor value={d.labelStyle} onChange={(s) => set((x) => void (x.labelStyle = s), 'cd-ls')} />
      </Group>
    </>
  );
}

// ---------------- TIMELINE ----------------
const ICONS = Object.keys(TIMELINE_ICON_LABELS) as TimelineIconName[];
export function TimelineItemsEditor({ items, onChange }: { items: TimelineItem[]; onChange: (items: TimelineItem[], group?: string) => void }) {
  const { pickMedia } = useEditor();
  const patch = (i: number, p: Partial<TimelineItem>, g?: string) => onChange(items.map((it, j) => (j === i ? { ...it, ...p } : it)), g);
  return (
    <>
      <SortableList
        items={items}
        onReorder={(next) => onChange(next)}
        render={(it, i, handle) => (
          <div className="rounded-xl border border-stone-200 p-2">
            <div className="flex items-center gap-1">
              {handle}
              <input className="ed-input !w-[72px]" type="time" value={it.time} onChange={(e) => patch(i, { time: e.target.value })} />
              <input className="ed-input" value={it.title} onChange={(e) => patch(i, { title: e.target.value }, `tl-t-${it.id}`)} />
              <MoveButtons onRemove={() => onChange(items.filter((_, j) => j !== i))} />
            </div>
            <div className="mt-1.5 flex items-center gap-1.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-stone-50">
                {it.customIcon ? <img src={it.customIcon} alt="" className="h-8 w-8 object-contain" /> : <HandIcon name={it.icon} className="h-8 w-8" style={{ color: 'var(--c-icon)' }} />}
              </div>
              <select className="ed-input" value={it.customIcon ? '__custom' : it.icon} onChange={(e) => e.target.value !== '__custom' && patch(i, { icon: e.target.value as TimelineIconName, customIcon: undefined })}>
                {ICONS.map((k) => (
                  <option key={k} value={k}>
                    {TIMELINE_ICON_LABELS[k]}
                  </option>
                ))}
                {it.customIcon && <option value="__custom">Icon riêng</option>}
              </select>
              <button
                className="ed-btn !px-2 !text-[11px]"
                title="Upload icon riêng (PNG/SVG nền trong suốt)"
                onClick={async () => {
                  const r = await pickMedia({ kind: 'icon', accept: 'image' });
                  if (r?.[0]) patch(i, { customIcon: r[0].url });
                }}
              >
                Icon riêng
              </button>
            </div>
            <input className="ed-input mt-1.5" placeholder="Mô tả ngắn (tùy chọn)" value={it.description} onChange={(e) => patch(i, { description: e.target.value }, `tl-d-${it.id}`)} />
          </div>
        )}
      />
      <button className="ed-btn mt-2 w-full" onClick={() => onChange([...items, { id: uid(), time: '12:00', title: 'Hoạt động mới', description: '', icon: 'heart' }])}>
        ＋ Thêm mốc
      </button>
    </>
  );
}
function TimelinePanel({ d, set }: { d: TimelineData; set: Setter<TimelineData> }) {
  return (
    <>
      <Group title="Bố cục">
        <Segmented
          value={d.layout}
          onChange={(layout) => set((x) => void (x.layout = layout))}
          options={[
            { value: 'vertical', label: 'Dọc' },
            { value: 'horizontal', label: 'Ngang' },
            { value: 'zigzag', label: 'Zigzag' },
          ]}
        />
        <div className="mt-3">
          <TextFieldEditor label="Tiêu đề" value={d.title} onChange={(v) => set((x) => void (x.title = v), 'tl-t')} />
          <TextFieldEditor label="Dòng phụ" value={d.subtitle} onChange={(v) => set((x) => void (x.subtitle = v), 'tl-s')} />
        </div>
      </Group>
      <Group title={`Các mốc (${d.items.length})`}>
        <TimelineItemsEditor items={d.items} onChange={(items, g) => set((x) => void (x.items = items), g)} />
        <p className="mt-2 text-[11px] text-stone-400">Màu icon chỉnh ở tab “Kiểu dáng” → Màu icon.</p>
      </Group>
      <Group title="Kiểu chữ" defaultOpen={false}>
        <span className="ed-label">Thời gian</span>
        <TextStyleEditor value={d.timeStyle} onChange={(s) => set((x) => void (x.timeStyle = s), 'tl-ts')} compact />
        <span className="ed-label mt-2">Tên hoạt động</span>
        <TextStyleEditor value={d.itemTitleStyle} onChange={(s) => set((x) => void (x.itemTitleStyle = s), 'tl-is')} compact />
        <span className="ed-label mt-2">Mô tả</span>
        <TextStyleEditor value={d.descStyle} onChange={(s) => set((x) => void (x.descStyle = s), 'tl-ds')} compact />
      </Group>
    </>
  );
}

// ---------------- QUOTE ----------------
export const QUOTE_SUGGESTIONS = [
  '“Vừa hay mùa hoa nở, cũng là mùa mình thành đôi.”',
  '“Giữa muôn vàn mùa xuân, em chọn mùa xuân có anh.”',
  '“Mùa xuân này, chúng mình có thêm một mái nhà để trở về.”',
  '“Chúng mình gặp nhau giữa những ngày bình thường, rồi cùng nhau viết nên những điều đặc biệt.”',
  '“Có người cùng đi qua năm tháng, ngày nào cũng hóa mùa xuân.”',
  '“Khởi đầu của một năm mới, cũng là khởi đầu của chúng mình.”',
];
function QuotePanel({ d, set }: { d: QuoteData; set: Setter<QuoteData> }) {
  return (
    <Group title="Quote">
      <TextFieldEditor label="Câu quote" value={d.quote} onChange={(v) => set((x) => void (x.quote = v), 'q-q')} multiline />
      <Field label="Gợi ý">
        <select className="ed-input" value="" onChange={(e) => e.target.value && set((x) => void (x.quote.text = e.target.value))}>
          <option value="">Chọn câu gợi ý…</option>
          {QUOTE_SUGGESTIONS.map((q) => (
            <option key={q} value={q}>
              {q}
            </option>
          ))}
        </select>
      </Field>
      <TextFieldEditor label="Tác giả / chú thích" value={d.author} onChange={(v) => set((x) => void (x.author = v), 'q-a')} />
      <Field label="Họa tiết">
        <Segmented
          value={d.ornament}
          onChange={(ornament) => set((x) => void (x.ornament = ornament))}
          options={[
            { value: 'flowers', label: 'Hoa' },
            { value: 'branch', label: 'Nhành lá' },
            { value: 'heart', label: 'Tim' },
            { value: 'none', label: 'Không' },
          ]}
        />
      </Field>
      <p className="text-[11px] text-stone-400">Ảnh nền, màu nước và hiệu ứng riêng cho quote: tab “Kiểu dáng”.</p>
    </Group>
  );
}

// ---------------- ALBUM ----------------
export function AlbumPhotosEditor({ photos, onChange, coverId, onCover }: { photos: AlbumPhoto[]; onChange: (p: AlbumPhoto[], g?: string) => void; coverId?: string; onCover?: (id: string) => void }) {
  const { pickMedia } = useEditor();
  return (
    <>
      <button
        className="ed-btn ed-btn-primary mb-2 w-full"
        onClick={async () => {
          const r = await pickMedia({ kind: 'photo', accept: 'image', multiple: true });
          if (r?.length) onChange([...photos, ...r.map((a) => ({ id: uid(), image: { url: a.url, alt: '' }, caption: '' }))]);
        }}
      >
        ＋ Thêm nhiều ảnh (upload hàng loạt)
      </button>
      <SortableList
        items={photos}
        grid
        onReorder={(p) => onChange(p)}
        render={(p, i, handle) => (
          <div className="group relative">
            <img src={p.image.url} alt="" className="aspect-square w-full rounded-lg object-cover" style={{ objectPosition: `${p.image.focalX ?? 50}% ${p.image.focalY ?? 50}%` }} />
            <div className="absolute left-1 top-1 rounded bg-white/90 text-[10px]">{handle}</div>
            {coverId === p.id && <span className="absolute bottom-1 left-1 rounded bg-rose-500 px-1 text-[9px] text-white">Đại diện</span>}
            <div className="absolute right-1 top-1 hidden flex-col gap-0.5 group-hover:flex">
              <button className="rounded bg-white/90 px-1 text-[10px]" title="Thay ảnh" onClick={async () => {
                const r = await pickMedia({ kind: 'photo', accept: 'image' });
                if (r?.[0]) onChange(photos.map((x, j) => (j === i ? { ...x, image: { ...x.image, url: r[0].url } } : x)));
              }}>⇄</button>
              {onCover && (
                <button className="rounded bg-white/90 px-1 text-[10px]" title="Chọn làm ảnh đại diện" onClick={() => onCover(p.id)}>
                  ★
                </button>
              )}
              <button className="rounded bg-white/90 px-1 text-[10px] text-rose-500" title="Xóa" onClick={() => onChange(photos.filter((_, j) => j !== i))}>
                ✕
              </button>
            </div>
            <input
              className="mt-1 w-full rounded border border-stone-200 px-1 py-0.5 text-[10px]"
              placeholder="Caption"
              value={p.caption || ''}
              onChange={(e) => onChange(photos.map((x, j) => (j === i ? { ...x, caption: e.target.value } : x)), `cap-${p.id}`)}
            />
            <details className="text-[10px] text-stone-500">
              <summary className="cursor-pointer">Crop</summary>
              <ImageField label="" value={p.image} onChange={(img) => img && onChange(photos.map((x, j) => (j === i ? { ...x, image: img } : x)), `crop-${p.id}`)} />
            </details>
          </div>
        )}
      />
    </>
  );
}
function AlbumPanel({ d, set }: { d: AlbumData; set: Setter<AlbumData> }) {
  return (
    <>
      <Group title="Chế độ hiển thị">
        <Select
          value={d.mode}
          onChange={(mode) => set((x) => void (x.mode = mode))}
          options={[
            { value: 'carousel', label: 'Swipe Carousel' },
            { value: 'slideshow', label: 'Full-width Slideshow' },
            { value: 'editorial', label: 'Editorial Gallery' },
            { value: 'masonry', label: 'Masonry Grid' },
            { value: 'polaroid', label: 'Polaroid Gallery' },
            { value: 'film', label: 'Film Strip' },
          ]}
        />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Field label="Tỷ lệ khung">
            <Select
              value={d.aspect}
              onChange={(aspect) => set((x) => void (x.aspect = aspect))}
              options={['3/4', '4/5', '2/3', '1/1', '4/3', '16/9', 'auto'].map((v) => ({ value: v, label: v === 'auto' ? 'Tự động' : v.replace('/', ':') }))}
            />
          </Field>
          <Field label="Khoảng cách">
            <input className="ed-input" type="number" min={0} max={40} value={d.gap} onChange={(e) => set((x) => void (x.gap = Number(e.target.value)))} />
          </Field>
        </div>
        <Toggle label="Tự động trình chiếu" checked={d.autoplay} onChange={(v) => set((x) => void (x.autoplay = v))} />
        {d.autoplay && (
          <Field label="Tốc độ slideshow">
            <Num value={d.intervalSec} min={2} max={15} unit="s" onChange={(v) => set((x) => void (x.intervalSec = v))} />
          </Field>
        )}
        <Toggle label="Nút điều hướng" checked={d.showArrows} onChange={(v) => set((x) => void (x.showArrows = v))} />
        <Toggle label="Chỉ báo vị trí ảnh" checked={d.showDots} onChange={(v) => set((x) => void (x.showDots = v))} />
        <Toggle label="Hiện caption" checked={d.showCaptions} onChange={(v) => set((x) => void (x.showCaptions = v))} />
      </Group>
      <Group title={`Ảnh (${d.photos.length})`}>
        <AlbumPhotosEditor photos={d.photos} onChange={(p, g) => set((x) => void (x.photos = p), g)} coverId={d.coverId} onCover={(id) => set((x) => void (x.coverId = id))} />
      </Group>
      <Group title="Tiêu đề" defaultOpen={false}>
        <TextFieldEditor label="Tiêu đề" value={d.title} onChange={(v) => set((x) => void (x.title = v), 'al-t')} />
        <TextFieldEditor label="Dòng phụ" value={d.subtitle} onChange={(v) => set((x) => void (x.subtitle = v), 'al-s')} />
      </Group>
    </>
  );
}

// ---------------- WISHES / RSVP ----------------
function WishesPanel({ d, set }: { d: WishesData; set: Setter<WishesData> }) {
  const { config, update } = useEditor();
  return (
    <>
      <Group title="Nội dung">
        <TextFieldEditor label="Tiêu đề" value={d.title} onChange={(v) => set((x) => void (x.title = v), 'w-t')} />
        <TextFieldEditor label="Dòng phụ" value={d.subtitle} onChange={(v) => set((x) => void (x.subtitle = v), 'w-s')} multiline />
        <Field label="Hiển thị lời chúc">
          <Segmented value={d.display} onChange={(display) => set((x) => void (x.display = display))} options={[{ value: 'cards', label: 'Thiệp giấy nhỏ' }, { value: 'editorial', label: 'Editorial' }]} />
        </Field>
        <Toggle label="Duyệt lời chúc trước khi công khai" checked={config.wishes.moderation} onChange={(v) => update((c) => void (c.wishes.moderation = v))} />
      </Group>
      <Group title="Nhãn & thông báo" defaultOpen={false}>
        {(['namePlaceholder', 'messagePlaceholder', 'buttonText', 'thankYou', 'pendingNote'] as const).map((k) => (
          <Field key={k} label={{ namePlaceholder: 'Gợi ý ô tên', messagePlaceholder: 'Gợi ý ô lời chúc', buttonText: 'Nút gửi', thankYou: 'Lời cảm ơn', pendingNote: 'Ghi chú khi chờ duyệt' }[k]}>
            <Text value={d[k]} onChange={(v) => set((x) => void (x[k] = v), `w-${k}`)} />
          </Field>
        ))}
      </Group>
    </>
  );
}
function RsvpPanel({ d, set }: { d: RsvpData; set: Setter<RsvpData> }) {
  const { config, update } = useEditor();
  const dl = config.rsvp.deadline ? new Date(config.rsvp.deadline) : null;
  const local = dl ? new Date(dl.getTime() - dl.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  return (
    <>
      <Group title="Nội dung">
        <TextFieldEditor label="Tiêu đề" value={d.title} onChange={(v) => set((x) => void (x.title = v), 'r-t')} multiline />
        <TextFieldEditor label="Dòng phụ" value={d.subtitle} onChange={(v) => set((x) => void (x.subtitle = v), 'r-s')} multiline />
        <Field label="Thời hạn xác nhận (tùy chọn)">
          <input className="ed-input" type="datetime-local" value={local} onChange={(e) => update((c) => void (c.rsvp.deadline = e.target.value ? new Date(e.target.value).toISOString() : null))} />
        </Field>
      </Group>
      <Group title="Trường thông tin">
        <Toggle label="Hỏi số điện thoại" checked={d.askPhone} onChange={(v) => set((x) => void (x.askPhone = v))} />
        <Toggle label="Hỏi số lượng trẻ em" checked={d.askChildren} onChange={(v) => set((x) => void (x.askChildren = v))} />
        <Toggle label="Hỏi suất ăn chay" checked={d.askVegetarian} onChange={(v) => set((x) => void (x.askVegetarian = v))} />
        <Field label="Số người đi cùng tối đa">
          <Num value={d.maxCompanions} min={0} max={20} onChange={(v) => set((x) => void (x.maxCompanions = v))} />
        </Field>
      </Group>
      <Group title="Nhãn & thông báo" defaultOpen={false}>
        {(['yesLabel', 'noLabel', 'buttonText', 'successYes', 'successNo', 'closedMessage'] as const).map((k) => (
          <Field key={k} label={{ yesLabel: 'Lựa chọn tham dự', noLabel: 'Lựa chọn không tham dự', buttonText: 'Nút gửi', successYes: 'Thông báo khi tham dự', successNo: 'Thông báo khi không tham dự', closedMessage: 'Khi hết hạn' }[k]}>
            <Text value={d[k]} onChange={(v) => set((x) => void (x[k] = v), `r-${k}`)} multiline={k.startsWith('success') || k === 'closedMessage'} rows={2} />
          </Field>
        ))}
      </Group>
    </>
  );
}

// ---------------- GIFT ----------------
function GiftPanel({ d, set }: { d: GiftData; set: Setter<GiftData> }) {
  return (
    <>
      <Group title="Nội dung">
        <TextFieldEditor label="Tiêu đề" value={d.title} onChange={(v) => set((x) => void (x.title = v), 'g-t')} />
        <TextFieldEditor label="Lời nhắn" value={d.message} onChange={(v) => set((x) => void (x.message = v), 'g-m')} multiline />
        <Field label="Cách hiển thị">
          <Segmented value={d.displayMode} onChange={(displayMode) => set((x) => void (x.displayMode = displayMode))} options={[{ value: 'popup', label: 'Popup khi bấm nút' }, { value: 'inline', label: 'Hiển thị luôn' }]} />
        </Field>
        {d.displayMode === 'popup' && (
          <Field label="Chữ trên nút">
            <Text value={d.buttonText} onChange={(v) => set((x) => void (x.buttonText = v), 'g-b')} />
          </Field>
        )}
      </Group>
      {d.accounts.map((a, i) => (
        <Group key={a.id} title={a.label || `Tài khoản ${i + 1}`}>
          <Toggle label="Hiển thị tài khoản này" checked={a.enabled} onChange={(v) => set((x) => void (x.accounts[i].enabled = v))} />
          <Field label="Nhãn">
            <Text value={a.label} onChange={(v) => set((x) => void (x.accounts[i].label = v), `ga-l${i}`)} />
          </Field>
          <ImageField label="Ảnh đại diện" value={a.avatar} onChange={(v) => set((x) => void (x.accounts[i].avatar = v))} kind="portrait" allowAdjust={false} />
          <Field label="Tên chủ tài khoản">
            <Text value={a.holder} onChange={(v) => set((x) => void (x.accounts[i].holder = v), `ga-h${i}`)} />
          </Field>
          <Field label="Ngân hàng">
            <Text value={a.bank} onChange={(v) => set((x) => void (x.accounts[i].bank = v), `ga-b${i}`)} />
          </Field>
          <Field label="Số tài khoản">
            <Text value={a.number} onChange={(v) => set((x) => void (x.accounts[i].number = v), `ga-n${i}`)} />
          </Field>
          <ImageField label="Ảnh QR chuyển khoản (tự tải lên)" value={a.qr} onChange={(v) => set((x) => void (x.accounts[i].qr = v))} kind="qr" allowAdjust={false} />
        </Group>
      ))}
      <p className="py-2 text-[11px] text-stone-400">Thông tin ngân hàng chỉ hiển thị khi bạn tự nhập – hệ thống không tạo dữ liệu giả.</p>
    </>
  );
}

// ---------------- THANK YOU ----------------
function ThankYouPanel({ d, set }: { d: ThankYouData; set: Setter<ThankYouData> }) {
  return (
    <Group title="Nội dung">
      <ImageField label="Ảnh cô dâu chú rể" value={d.image} onChange={(v) => set((x) => void (x.image = v))} />
      <TextFieldEditor label="Lời cảm ơn" value={d.message} onChange={(v) => set((x) => void (x.message = v), 'ty-m')} multiline />
      <TextFieldEditor label="Chữ ký" value={d.signature} onChange={(v) => set((x) => void (x.signature = v), 'ty-s')} />
      <TextFieldEditor label="Dòng cuối trang" value={d.footerNote} onChange={(v) => set((x) => void (x.footerNote = v), 'ty-f')} />
    </Group>
  );
}

// ---------------- Router ----------------
export function ContentPanel({ section }: { section: Section }) {
  const { update } = useEditor();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const set: Setter<any> = (mut, group) =>
    update((c) => {
      const s = c.sections.find((x) => x.id === section.id);
      if (s) mut(s.data);
    }, group ? `${section.id}:${group}` : undefined);

  switch (section.type) {
    case 'hero':
      return <HeroPanel d={section.data} set={set} />;
    case 'couple':
      return <CouplePanel d={section.data} set={set} />;
    case 'events':
      return <EventsPanel d={section.data} set={set} />;
    case 'countdown':
      return <CountdownPanel d={section.data} set={set} />;
    case 'timeline':
      return <TimelinePanel d={section.data} set={set} />;
    case 'quote':
      return <QuotePanel d={section.data} set={set} />;
    case 'album':
      return <AlbumPanel d={section.data} set={set} />;
    case 'wishes':
      return <WishesPanel d={section.data} set={set} />;
    case 'rsvp':
      return <RsvpPanel d={section.data} set={set} />;
    case 'gift':
      return <GiftPanel d={section.data} set={set} />;
    case 'thankyou':
      return <ThankYouPanel d={section.data} set={set} />;
    case 'custom':
      return <ElementsEditor section={section} />;
  }
}
