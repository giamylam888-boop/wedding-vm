// Họa tiết hoa màu nước – SVG tự vẽ (nguyên bản), tô màu bằng biến theme.
import { useId, type CSSProperties } from 'react';

interface Props {
  className?: string;
  style?: CSSProperties;
  color?: string; // màu cánh hoa
  leaf?: string; // màu lá
  title?: string;
}

/** Bộ lọc tạo vân màu nước: viền loang + hạt giấy. */
function WaterFilter({ id, seed = 3 }: { id: string; seed?: number }) {
  return (
    <defs>
      <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed={seed} result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feGaussianBlur in="d" stdDeviation="0.6" result="b" />
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed={seed + 4} result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.05" result="g2" />
        <feComposite in="b" in2="g2" operator="in" />
      </filter>
    </defs>
  );
}

function Petal({ d, fill, op = 0.55 }: { d: string; fill: string; op?: number }) {
  return <path d={d} fill={fill} opacity={op} />;
}

/** Hoa mẫu đơn lớn – dùng ở góc thiệp. */
export function Peony({ className, style, color = 'var(--c-primary)', leaf = 'var(--c-secondary)', title }: Props) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={!title} aria-label={title}>
      <WaterFilter id={`wf${id}`} seed={5} />
      <g filter={`url(#wf${id})`}>
        <Petal d="M40 150c-22-18-30-48-10-60 16-9 34 6 44 22-14-2-30 8-34 38z" fill={leaf} op={0.5} />
        <Petal d="M150 160c20-6 38-26 30-44-8-16-30-12-44 0 14 6 20 24 14 44z" fill={leaf} op={0.45} />
        <Petal d="M100 46c-30-2-58 24-56 54 2 34 30 56 58 56s56-22 56-56c0-30-26-56-58-54z" fill={color} op={0.35} />
        <Petal d="M100 62c-22 0-42 18-40 42 2 22 20 38 40 38s38-16 40-38c2-24-18-42-40-42z" fill={color} op={0.45} />
        <Petal d="M74 92c6-16 20-24 30-22 12 2 22 12 24 24-8-6-20-8-30-4-10 4-18 10-24 2z" fill={color} op={0.65} />
        <Petal d="M86 112c4 12 16 18 26 16 10-2 18-12 16-24-6 8-14 12-22 12s-14-2-20-4z" fill={color} op={0.6} />
        <circle cx="102" cy="100" r="9" fill={color} opacity="0.85" />
      </g>
      <g fill="none" stroke={color} strokeWidth="1" strokeLinecap="round" opacity="0.55">
        <path d="M70 100c8-22 40-30 58-10" />
        <path d="M78 120c14 14 40 12 50-6" />
      </g>
    </svg>
  );
}

/** Nhành lá mảnh – dùng cho divider, quote. */
export function Branch({ className, style, color = 'var(--c-secondary)', leaf, title }: Props) {
  const id = useId().replace(/:/g, '');
  const c = leaf || color;
  return (
    <svg viewBox="0 0 240 80" className={className} style={style} aria-hidden={!title} aria-label={title}>
      <WaterFilter id={`wb${id}`} seed={8} />
      <path d="M10 60C60 40 120 34 230 20" fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <g filter={`url(#wb${id})`} fill={c}>
        {[
          [40, 50, -30],
          [70, 43, 25],
          [98, 39, -28],
          [128, 34, 22],
          [156, 31, -26],
          [186, 26, 20],
          [212, 22, -22],
        ].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y - (i % 2 ? -7 : 7)} rx="13" ry="5.5" transform={`rotate(${r} ${x} ${y})`} opacity={0.45 + (i % 3) * 0.1} />
        ))}
      </g>
    </svg>
  );
}

/** Cụm hoa nhỏ – dùng trang trí quote, footer. */
export function Cluster({ className, style, color = 'var(--c-primary)', leaf = 'var(--c-secondary)', title }: Props) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 160 120" className={className} style={style} aria-hidden={!title} aria-label={title}>
      <WaterFilter id={`wc${id}`} seed={11} />
      <g filter={`url(#wc${id})`}>
        <ellipse cx="38" cy="86" rx="26" ry="9" transform="rotate(-24 38 86)" fill={leaf} opacity="0.5" />
        <ellipse cx="124" cy="88" rx="24" ry="8" transform="rotate(26 124 88)" fill={leaf} opacity="0.45" />
        <ellipse cx="82" cy="98" rx="20" ry="7" fill={leaf} opacity="0.4" />
        <circle cx="62" cy="62" r="24" fill={color} opacity="0.45" />
        <circle cx="62" cy="62" r="13" fill={color} opacity="0.55" />
        <circle cx="104" cy="56" r="20" fill={color} opacity="0.38" />
        <circle cx="104" cy="56" r="9" fill={color} opacity="0.6" />
        <circle cx="84" cy="30" r="11" fill={color} opacity="0.4" />
      </g>
      <g fill={color} opacity="0.7">
        <circle cx="122" cy="26" r="2.2" />
        <circle cx="132" cy="40" r="1.6" />
        <circle cx="28" cy="40" r="1.8" />
      </g>
    </svg>
  );
}

/** Nụ hoa nhỏ có cuống – dùng làm bông rơi nhẹ. */
export function Bud({ className, style, color = 'var(--c-primary)', leaf = 'var(--c-secondary)' }: Props) {
  return (
    <svg viewBox="0 0 40 60" className={className} style={style} aria-hidden>
      <path d="M20 58C20 44 19 32 20 22" stroke={leaf} strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.8" />
      <ellipse cx="13" cy="42" rx="7" ry="3" transform="rotate(-35 13 42)" fill={leaf} opacity="0.55" />
      <path d="M20 6c-8 4-10 14-4 18 2 1 6 1 8 0 6-4 4-14-4-18z" fill={color} opacity="0.7" />
    </svg>
  );
}

export function Petal1({ className, style, color = 'var(--c-primary)' }: Props) {
  return (
    <svg viewBox="0 0 20 20" className={className} style={style} aria-hidden>
      <path d="M10 1c5 4 7 10 0 18C3 11 5 5 10 1z" fill={color} opacity="0.75" />
    </svg>
  );
}

/** Bó hoa góc: kết hợp mẫu đơn + nhành lá. */
export function CornerBouquet({ className, style, flip = false }: { className?: string; style?: CSSProperties; flip?: boolean }) {
  return (
    <div className={className} style={{ ...style, transform: `${style?.transform || ''} ${flip ? 'scaleX(-1)' : ''}` }} aria-hidden>
      <div className="relative h-full w-full">
        <Branch className="absolute left-[10%] top-[48%] w-[95%] -rotate-[28deg]" />
        <Branch className="absolute left-[2%] top-[8%] w-[70%] rotate-[64deg]" />
        <Peony className="absolute left-0 top-0 w-[72%]" />
        <Cluster className="absolute left-[46%] top-[34%] w-[42%]" />
      </div>
    </div>
  );
}

export function FloralDivider({ className, style, variant = 'floral' }: { className?: string; style?: CSSProperties; variant?: string }) {
  if (variant === 'line') {
    return (
      <div className={className} style={style} aria-hidden>
        <div className="mx-auto h-px w-full" style={{ background: 'var(--c-line)' }} />
      </div>
    );
  }
  if (variant === 'dots') {
    return (
      <div className={`flex items-center justify-center gap-2 ${className || ''}`} style={style} aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--c-decor)' }} />
        ))}
      </div>
    );
  }
  if (variant === 'heart') {
    return (
      <div className={`flex items-center gap-3 ${className || ''}`} style={style} aria-hidden>
        <span className="h-px flex-1" style={{ background: 'var(--c-line)' }} />
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="var(--c-decor)">
          <path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z" />
        </svg>
        <span className="h-px flex-1" style={{ background: 'var(--c-line)' }} />
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-2 ${className || ''}`} style={style} aria-hidden>
      <span className="h-px flex-1" style={{ background: 'var(--c-line)' }} />
      <Cluster className="h-8 w-12 shrink-0" />
      <span className="h-px flex-1" style={{ background: 'var(--c-line)' }} />
    </div>
  );
}

export const FLOWER_VARIANTS = [
  { id: 'peony', label: 'Mẫu đơn' },
  { id: 'cluster', label: 'Cụm hoa nhỏ' },
  { id: 'branch', label: 'Nhành lá' },
  { id: 'bud', label: 'Nụ hoa' },
  { id: 'bouquet', label: 'Bó hoa góc' },
];

export function FlowerArt({ variant, className, style, color }: { variant?: string; className?: string; style?: CSSProperties; color?: string }) {
  switch (variant) {
    case 'cluster':
      return <Cluster className={className} style={style} color={color} />;
    case 'branch':
      return <Branch className={className} style={style} color={color} />;
    case 'bud':
      return <Bud className={className} style={style} color={color} />;
    case 'bouquet':
      return <CornerBouquet className={`aspect-square ${className || ''}`} style={style} />;
    default:
      return <Peony className={className} style={style} color={color} />;
  }
}
