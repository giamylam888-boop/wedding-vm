import type { AnimationName, SectionStyle } from '../../config/types';
import { ColorInput, Field, Group, ImageField, Num, Segmented, Select } from '../fields';

export const ANIMATIONS: { value: AnimationName; label: string }[] = [
  { value: 'none', label: 'Không' },
  { value: 'fadeIn', label: 'Fade In' },
  { value: 'fadeUp', label: 'Fade Up' },
  { value: 'blurReveal', label: 'Soft Blur Reveal' },
  { value: 'watercolorReveal', label: 'Watercolor Reveal' },
  { value: 'zoomSoft', label: 'Zoom nhẹ' },
];

export function StylePanel({ value, onChange }: { value: SectionStyle; onChange: (s: SectionStyle) => void }) {
  const s = value;
  const set = (p: Partial<SectionStyle>) => onChange({ ...s, ...p });
  return (
    <div>
      <Group title="Nền & lớp phủ">
        <Field label="Màu nền">
          <ColorInput value={s.bg} onChange={(bg) => set({ bg: bg || undefined })} />
        </Field>
        <ImageField label="Ảnh nền" value={s.bgImage} onChange={(bgImage) => set({ bgImage })} kind="decor" />
        <Field label="Màu lớp phủ">
          <ColorInput value={s.overlayColor} onChange={(overlayColor) => set({ overlayColor })} allowVars={false} />
        </Field>
        <Field label="Độ đậm lớp phủ">
          <Num value={Math.round((s.overlayOpacity ?? 0) * 100)} min={0} max={100} unit="%" onChange={(v) => set({ overlayOpacity: v / 100 })} />
        </Field>
        <Field label="Họa tiết hoa">
          <Select
            value={s.decoration || 'none'}
            onChange={(decoration) => set({ decoration })}
            options={[
              { value: 'none', label: 'Không' },
              { value: 'corners', label: 'Bốn góc' },
              { value: 'top', label: 'Góc trên' },
              { value: 'bottom', label: 'Góc dưới' },
              { value: 'both', label: 'Trên & dưới' },
            ]}
          />
        </Field>
      </Group>
      <Group title="Màu thành phần" defaultOpen={false}>
        <Field label="Màu chữ">
          <ColorInput value={s.textColor} onChange={(textColor) => set({ textColor: textColor || undefined })} />
        </Field>
        <Field label="Màu nút">
          <ColorInput value={s.accentColor} onChange={(accentColor) => set({ accentColor: accentColor || undefined })} />
        </Field>
        <Field label="Màu chữ trên nút">
          <ColorInput value={s.buttonTextColor} onChange={(buttonTextColor) => set({ buttonTextColor: buttonTextColor || undefined })} />
        </Field>
        <Field label="Màu icon">
          <ColorInput value={s.iconColor} onChange={(iconColor) => set({ iconColor: iconColor || undefined })} />
        </Field>
        <Field label="Màu họa tiết">
          <ColorInput value={s.decorColor} onChange={(decorColor) => set({ decorColor: decorColor || undefined })} />
        </Field>
      </Group>
      <Group title="Bố cục & khoảng cách" defaultOpen={false}>
        <Field label="Căn chỉnh">
          <Segmented
            value={s.align || 'center'}
            onChange={(align) => set({ align })}
            options={[
              { value: 'left', label: 'Trái' },
              { value: 'center', label: 'Giữa' },
              { value: 'right', label: 'Phải' },
            ]}
          />
        </Field>
        <Field label="Padding trên/dưới">
          <Num value={s.paddingY ?? 72} min={0} max={240} unit="px" onChange={(paddingY) => set({ paddingY })} />
        </Field>
        <Field label="Padding trái/phải">
          <Num value={s.paddingX ?? 24} min={0} max={120} unit="px" onChange={(paddingX) => set({ paddingX })} />
        </Field>
        <Field label="Margin trên/dưới">
          <Num value={s.marginY ?? 0} min={0} max={160} unit="px" onChange={(marginY) => set({ marginY })} />
        </Field>
        <Field label="Chiều rộng nội dung tối đa" hint="0 = toàn màn hình">
          <Num value={s.maxWidth ?? 720} min={0} max={1400} step={10} unit="px" onChange={(maxWidth) => set({ maxWidth })} />
        </Field>
        <Field label="Độ trong suốt section">
          <Num value={Math.round((s.opacity ?? 1) * 100)} min={10} max={100} unit="%" onChange={(v) => set({ opacity: v === 100 ? undefined : v / 100 })} />
        </Field>
      </Group>
      <Group title="Khung & bóng" defaultOpen={false}>
        <Field label="Viền">
          <Num value={s.borderWidth ?? 0} min={0} max={6} unit="px" onChange={(borderWidth) => set({ borderWidth })} />
        </Field>
        {!!s.borderWidth && (
          <Field label="Màu viền">
            <ColorInput value={s.borderColor} onChange={(borderColor) => set({ borderColor })} />
          </Field>
        )}
        <Field label="Bo góc">
          <Num value={s.radius ?? 0} min={0} max={48} unit="px" onChange={(radius) => set({ radius })} />
        </Field>
        <Field label="Đổ bóng">
          <Segmented
            value={s.shadow || 'none'}
            onChange={(shadow) => set({ shadow })}
            options={[
              { value: 'none', label: 'Không' },
              { value: 'soft', label: 'Nhẹ' },
              { value: 'medium', label: 'Vừa' },
            ]}
          />
        </Field>
        <Field label="Mặt nạ ảnh (image mask)">
          <Select
            value={s.imageMask || 'none'}
            onChange={(imageMask) => set({ imageMask })}
            options={[
              { value: 'none', label: 'Không' },
              { value: 'arch', label: 'Hình vòm' },
              { value: 'circle', label: 'Tròn' },
              { value: 'rounded', label: 'Bo tròn' },
              { value: 'soft', label: 'Viền mềm (feather)' },
            ]}
          />
        </Field>
      </Group>
      <Group title="Hiệu ứng xuất hiện" defaultOpen={false}>
        <Field label="Animation">
          <Select value={s.animation || 'none'} onChange={(animation) => set({ animation })} options={ANIMATIONS} />
        </Field>
        <Field label="Thời lượng">
          <Num value={s.animDuration ?? 0.9} min={0.2} max={3} step={0.1} unit="s" onChange={(animDuration) => set({ animDuration })} />
        </Field>
        <Field label="Độ trễ">
          <Num value={s.animDelay ?? 0} min={0} max={2} step={0.1} unit="s" onChange={(animDelay) => set({ animDelay })} />
        </Field>
      </Group>
    </div>
  );
}
