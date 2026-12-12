import { motion, useScroll, useTransform } from 'motion/react';
import { useRef, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import type { HeroLayer, SectionOf } from '../../config/types';
import { useInv } from '../context';
import { Img, Txt, SectionShell } from '../primitives';
import { withAlpha } from '../../config/themes';
import { Petal1 } from '../../components/art/Flowers';

export function FloatingPetals({ count = 9 }: { count?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[1] overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const left = (i * 37 + 11) % 100;
        const dur = 14 + ((i * 7) % 9);
        const delay = -((i * 5.3) % dur);
        const size = 10 + ((i * 3) % 9);
        return (
          <Petal1
            key={i}
            className="petal absolute"
            style={{ left: `${left}%`, top: '-6%', width: size, height: size, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
          />
        );
      })}
    </div>
  );
}

export function HeroSection({ section }: { section: SectionOf<'hero'> }) {
  const { mode, wide, config, reducedMotion, selection, onSelect, onPatchLayer } = useInv();
  const d = section.data;
  const boxRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const parallaxOn = mode === 'public' && config.animations.parallax && !reducedMotion;
  const y = useTransform(scrollY, [0, 900], [0, parallaxOn ? 140 : 0]);

  const fade = Math.max(0, Math.min(70, d.fadeBottom));
  const masks = [`linear-gradient(to bottom, #000 ${100 - fade}%, transparent 100%)`];
  if (d.fadeEdges) masks.push('linear-gradient(to right, transparent 0%, #000 7%, #000 93%, transparent 100%)');
  const maskStyle = {
    WebkitMaskImage: masks.join(', '),
    maskImage: masks.join(', '),
    WebkitMaskComposite: masks.length > 1 ? 'source-in' : undefined,
    maskComposite: masks.length > 1 ? 'intersect' : undefined,
  } as CSSProperties;

  const startDrag = (layer: HeroLayer) => (e: RPointerEvent<HTMLDivElement>) => {
    if (mode !== 'editor') return;
    e.stopPropagation();
    onSelect?.({ sectionId: section.id, layerId: layer.id });
    if (layer.locked || !boxRef.current) return;
    const rect = boxRef.current.getBoundingClientRect();
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = wide ? layer.x : layer.xMobile ?? layer.x;
    const oy = wide ? layer.y : layer.yMobile ?? layer.y;
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const nx = Math.round(Math.max(0, Math.min(100, ox + ((ev.clientX - sx) / rect.width) * 100)) * 10) / 10;
      const ny = Math.round(Math.max(0, Math.min(100, oy + ((ev.clientY - sy) / rect.height) * 100)) * 10) / 10;
      onPatchLayer?.(section.id, layer.id, wide ? { x: nx, y: ny } : { xMobile: nx, yMobile: ny });
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  return (
    <SectionShell section={section} full>
      <div ref={boxRef} className="relative w-full overflow-hidden" style={{ height: mode === 'editor' ? `${Math.min(d.heightVh, 100) * 7.2}px` : `${d.heightVh}svh`, minHeight: 420 }}>
        <motion.div className="absolute inset-0" style={{ y, ...maskStyle }}>
          <Img img={d.image} className="h-[112%] w-full" eager placeholder="Ảnh bìa cô dâu chú rể" />
          {d.overlayOpacity > 0 && (
            <div className="absolute inset-0" style={{ background: withAlpha(d.overlayColor || '#000000', d.overlayOpacity) }} />
          )}
        </motion.div>
        {config.animations.floatingFlowers && !reducedMotion && <FloatingPetals />}
        {d.layers.map((layer) => {
          if (layer.field.hidden) return null;
          const x = wide ? layer.x : layer.xMobile ?? layer.x;
          const yy = wide ? layer.y : layer.yMobile ?? layer.y;
          const sel = selection?.layerId === layer.id;
          return (
            <div
              key={layer.id}
              data-layer
              onPointerDown={startDrag(layer)}
              className={`absolute z-[2] -translate-x-1/2 -translate-y-1/2 text-center ${mode === 'editor' ? (layer.locked ? 'cursor-pointer' : 'cursor-move') + ' touch-none select-none' : ''}`}
              style={{
                left: `${x}%`,
                top: `${yy}%`,
                width: layer.maxWidth ? `${layer.maxWidth}%` : 'max-content',
                maxWidth: '96%',
                outline: sel ? '1.5px dashed #fff' : undefined,
                outlineOffset: 6,
              }}
            >
              <Txt f={layer.field} />
            </div>
          );
        })}
      </div>
    </SectionShell>
  );
}
