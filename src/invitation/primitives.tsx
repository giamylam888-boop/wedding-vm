import { motion, type TargetAndTransition } from 'motion/react';
import type { CSSProperties, ElementType, ReactNode } from 'react';
import type { AnimationName, ImageRef, Section, SectionStyle, TextField, TextStyle } from '../config/types';
import { textStyleToCss } from '../lib/fonts';
import { useInv, useTemplate } from './context';
import { CornerBouquet, Cluster } from '../components/art/Flowers';
import { withAlpha } from '../config/themes';

// ---------------- Text ----------------
export function Txt({
  f,
  as: Tag = 'p',
  className = '',
  base,
  style,
}: {
  f: TextField | undefined;
  as?: ElementType;
  className?: string;
  base?: TextStyle;
  style?: CSSProperties;
}) {
  const { config, wide } = useInv();
  const tpl = useTemplate();
  if (!f || f.hidden || !f.text?.trim()) return null;
  const css = { ...textStyleToCss({ ...base, ...f.style }, config.customFonts, wide), ...style };
  return (
    <Tag className={`whitespace-pre-line break-words ${className}`} style={css}>
      {tpl(f.text)}
    </Tag>
  );
}

export function styleCss(s: TextStyle | undefined, wide = false): CSSProperties {
  return textStyleToCss(s, [], wide);
}

// ---------------- Image ----------------
export function imgFilter(img: ImageRef) {
  const parts: string[] = [];
  if (img.brightness !== undefined && img.brightness !== 100) parts.push(`brightness(${img.brightness}%)`);
  if (img.contrast !== undefined && img.contrast !== 100) parts.push(`contrast(${img.contrast}%)`);
  if (img.saturate !== undefined && img.saturate !== 100) parts.push(`saturate(${img.saturate}%)`);
  if (img.blur) parts.push(`blur(${img.blur}px)`);
  return parts.join(' ') || undefined;
}

export function Img({
  img,
  className = '',
  style,
  imgClassName = '',
  eager = false,
  placeholder = 'Ảnh',
  onClick,
}: {
  img: ImageRef | null | undefined;
  className?: string;
  style?: CSSProperties;
  imgClassName?: string;
  eager?: boolean;
  placeholder?: string;
  onClick?: () => void;
}) {
  const { wide, mode } = useInv();
  if (!img?.url) {
    return (
      <div
        className={`flex items-center justify-center overflow-hidden ${className}`}
        style={{ background: 'linear-gradient(135deg, var(--c-soft), color-mix(in srgb, var(--c-secondary) 35%, var(--c-bg)))', ...style }}
      >
        <div className="flex flex-col items-center gap-1 p-3 text-center" style={{ color: 'var(--c-muted)' }}>
          <Cluster className="h-10 w-14 opacity-70" />
          {mode === 'editor' && <span className="text-[11px] tracking-wide">{placeholder} · chọn ở bảng thuộc tính</span>}
        </div>
      </div>
    );
  }
  const fx = wide ? img.focalX ?? 50 : img.focalXMobile ?? img.focalX ?? 50;
  const fy = wide ? img.focalY ?? 50 : img.focalYMobile ?? img.focalY ?? 50;
  return (
    <div data-img className={`overflow-hidden ${className}`} style={style} onClick={onClick}>
      <img
        src={img.url}
        alt={img.alt || ''}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        className={`block h-full w-full object-cover ${imgClassName}`}
        style={{
          objectPosition: `${fx}% ${fy}%`,
          transform: img.zoom && img.zoom !== 1 ? `scale(${img.zoom})` : undefined,
          transformOrigin: `${fx}% ${fy}%`,
          filter: imgFilter(img),
        }}
      />
    </div>
  );
}

// ---------------- Animation ----------------
type Anim = { initial: TargetAndTransition; animate: TargetAndTransition };
export function animFor(name: AnimationName | undefined, toggles: Record<string, boolean>, reduced: boolean): Anim | null {
  if (reduced || !name || name === 'none') return null;
  const map: Record<Exclude<AnimationName, 'none'>, [string, Anim]> = {
    fadeIn: ['fadeIn', { initial: { opacity: 0 }, animate: { opacity: 1 } }],
    fadeUp: ['fadeUp', { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 } }],
    blurReveal: ['blurReveal', { initial: { opacity: 0, filter: 'blur(10px)' }, animate: { opacity: 1, filter: 'blur(0px)' } }],
    watercolorReveal: [
      'watercolorReveal',
      {
        initial: { opacity: 0, clipPath: 'ellipse(20% 14% at 50% 50%)', filter: 'blur(6px)' },
        animate: { opacity: 1, clipPath: 'ellipse(120% 120% at 50% 50%)', filter: 'blur(0px)' },
      },
    ],
    zoomSoft: ['fadeIn', { initial: { opacity: 0, scale: 1.04 }, animate: { opacity: 1, scale: 1 } }],
  };
  const entry = map[name];
  if (!entry) return null;
  if (toggles[entry[0]] === false) return null;
  return entry[1];
}

export function Reveal({
  animation,
  duration = 0.9,
  delay = 0,
  children,
  className,
  style,
}: {
  animation?: AnimationName;
  duration?: number;
  delay?: number;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const { config, reducedMotion, mode } = useInv();
  const a = animFor(animation, config.animations as unknown as Record<string, boolean>, reducedMotion);
  if (!a) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      className={className}
      style={style}
      initial={a.initial}
      whileInView={a.animate}
      viewport={{ once: mode === 'public', amount: 0.15 }}
      transition={{ duration, delay, ease: [0.22, 0.61, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

// ---------------- Section shell ----------------
const SHADOW = { none: undefined, soft: '0 10px 40px -18px rgba(80,60,50,.18)', medium: '0 18px 50px -20px rgba(80,60,50,.28)' };

export function sectionVars(st: SectionStyle): CSSProperties {
  const v: Record<string, string> = {};
  if (st.accentColor) v['--c-accent'] = st.accentColor;
  if (st.buttonTextColor) v['--c-accent-text'] = st.buttonTextColor;
  if (st.decorColor) v['--c-decor'] = st.decorColor;
  if (st.iconColor) v['--c-icon'] = st.iconColor;
  if (st.textColor) v['--c-text'] = st.textColor;
  return v as CSSProperties;
}

export function SectionShell({
  section,
  children,
  full = false,
  innerClassName = '',
}: {
  section: Section;
  children: ReactNode;
  full?: boolean;
  innerClassName?: string;
}) {
  const { mode, selection, onSelect } = useInv();
  const st = section.style || {};
  const selected = mode === 'editor' && selection?.sectionId === section.id && !selection.elementId && !selection.layerId;
  const deco = st.decoration || 'none';
  return (
    <section
      id={`sec-${section.id}`}
      data-section={section.type}
      onClickCapture={
        mode === 'editor'
          ? (e) => {
              if ((e.target as HTMLElement).closest('[data-el],[data-layer]')) return;
              onSelect?.({ sectionId: section.id });
            }
          : undefined
      }
      className={`relative isolate ${st.imageMask && st.imageMask !== 'none' ? `imask-${st.imageMask}` : ''} ${mode === 'editor' ? 'cursor-pointer' : ''}`}
      style={{
        ...sectionVars(st),
        background: st.bg || undefined,
        color: st.textColor || 'var(--c-text)',
        marginTop: st.marginY,
        marginBottom: st.marginY,
        opacity: st.opacity,
        textAlign: st.align && st.align !== 'justify' ? st.align : undefined,
        outline: selected ? '2px solid #C98A97' : undefined,
        outlineOffset: -2,
      }}
    >
      {st.bgImage?.url && (
        <div className="absolute inset-0 -z-10">
          <Img img={st.bgImage} className="h-full w-full" />
        </div>
      )}
      {(st.overlayOpacity ?? 0) > 0 && (
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{ background: withAlpha(st.overlayColor || '#FFFFFF', st.overlayOpacity ?? 0) }}
        />
      )}
      {(deco === 'corners' || deco === 'both' || deco === 'top') && (
        <>
          <CornerBouquet className="pointer-events-none absolute -left-6 -top-6 -z-10 h-32 w-32 opacity-80 @2xl:h-44 @2xl:w-44" />
          {deco !== 'top' && (
            <CornerBouquet flip className="pointer-events-none absolute -right-6 -top-6 -z-10 h-28 w-28 opacity-70 @2xl:h-40 @2xl:w-40" />
          )}
        </>
      )}
      {(deco === 'bottom' || deco === 'both') && (
        <CornerBouquet
          flip
          className="pointer-events-none absolute -bottom-8 -right-6 -z-10 h-32 w-32 rotate-180 opacity-75 @2xl:h-44 @2xl:w-44"
        />
      )}
      {deco === 'corners' && (
        <CornerBouquet className="pointer-events-none absolute -bottom-8 -left-6 -z-10 h-28 w-28 -scale-y-100 opacity-60 @2xl:h-36 @2xl:w-36" />
      )}
      <Reveal animation={st.animation} duration={st.animDuration} delay={st.animDelay}>
        {full ? (
          children
        ) : (
          <div
            className={`mx-auto ${innerClassName}`}
            style={{
              maxWidth: st.maxWidth || undefined,
              paddingTop: st.paddingY,
              paddingBottom: st.paddingY,
              paddingLeft: st.paddingX,
              paddingRight: st.paddingX,
            }}
          >
            <div
              style={{
                borderRadius: st.radius,
                border: st.borderWidth ? `${st.borderWidth}px solid ${st.borderColor || 'var(--c-line)'}` : undefined,
                boxShadow: st.shadow ? SHADOW[st.shadow] : undefined,
                padding: st.borderWidth || (st.shadow && st.shadow !== 'none') ? '28px 20px' : undefined,
                background: st.borderWidth || (st.shadow && st.shadow !== 'none') ? 'var(--c-bg)' : undefined,
              }}
            >
              {children}
            </div>
          </div>
        )}
      </Reveal>
    </section>
  );
}

// ---------------- Buttons ----------------
export function Btn({
  children,
  onClick,
  href,
  variant = 'solid',
  className = '',
  type = 'button',
  disabled,
  style,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: 'solid' | 'outline' | 'ghost';
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  style?: CSSProperties;
}) {
  const cls = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-[13px] font-medium tracking-[0.08em] transition active:scale-[.98] disabled:opacity-50 ${className}`;
  const st: CSSProperties =
    variant === 'solid'
      ? { background: 'var(--c-accent)', color: 'var(--c-accent-text)', ...style }
      : variant === 'outline'
        ? { border: '1px solid var(--c-accent)', color: 'var(--c-accent)', ...style }
        : { color: 'var(--c-accent)', ...style };
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} style={st}>
        {children}
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} className={cls} style={st} disabled={disabled}>
      {children}
    </button>
  );
}

export function maskClass(mask?: SectionStyle['imageMask']) {
  switch (mask) {
    case 'arch':
      return 'rounded-t-full';
    case 'circle':
      return 'rounded-full';
    case 'rounded':
      return 'rounded-3xl';
    case 'soft':
      return 'mask-soft';
    default:
      return '';
  }
}
