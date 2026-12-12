import { useEffect, useState, type PointerEvent as RPE } from 'react';
import QRCode from 'qrcode';
import type { CanvasElement, SectionOf } from '../../config/types';
import { Btn, Img, SectionShell, Txt } from '../primitives';
import { useInv } from '../context';
import { FlowerArt, FloralDivider } from '../../components/art/Flowers';
import { HandIcon } from '../../components/art/Icons';
import { CountdownDisplay } from './Countdown';
import { TimelineView } from './Timeline';
import { MiniCalendar } from './Events';
import { AlbumView } from './Album';
import { RsvpForm, WishesBlock } from './Forms';
import { mapsEmbedUrl } from '../../lib/time';
import { sectionData } from '../../config/defaults';
import type { RsvpData, TimelineIconName, WishesData, AlbumData } from '../../config/types';
import { music } from '../../lib/audio';

function QrImage({ text }: { text: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!text) return setSrc('');
    QRCode.toDataURL(text, { margin: 1, width: 512, color: { dark: '#3d3531', light: '#ffffff' } })
      .then(setSrc)
      .catch(() => setSrc(''));
  }, [text]);
  if (!src) return <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-dashed text-xs opacity-60">Nhập nội dung QR</div>;
  return <img src={src} alt="Mã QR" className="aspect-square w-full rounded-xl bg-white p-2" />;
}

function ElementContent({ el }: { el: CanvasElement }) {
  const { config, mode } = useInv();
  switch (el.type) {
    case 'heading':
      return <Txt f={el.text} as="h2" />;
    case 'paragraph':
    case 'text':
      return <Txt f={el.text} />;
    case 'image':
      return (
        <Img
          img={el.image}
          className={`w-full ${el.variant === 'arch' ? 'rounded-t-full' : el.variant === 'circle' ? 'rounded-full' : el.variant === 'square' ? '' : 'rounded-2xl'}`}
          style={{ aspectRatio: el.image?.aspect && el.image.aspect !== 'auto' ? el.image.aspect : '4/5' }}
        />
      );
    case 'album':
      return <AlbumView d={{ ...(sectionData('album') as AlbumData), photos: el.images || [], title: { text: '' }, subtitle: { text: '' } }} />;
    case 'button':
      return (
        <div className="flex justify-center">
          <Btn href={el.href || undefined}>
            <Txt f={el.text} as="span" />
          </Btn>
        </div>
      );
    case 'divider':
      return <FloralDivider variant={el.variant} />;
    case 'illustration':
    case 'flower':
      return <FlowerArt variant={el.variant} className="h-auto w-full" color={el.color || undefined} />;
    case 'icon':
      return <HandIcon name={(el.variant as TimelineIconName) || 'heart'} className="h-auto w-full" style={{ color: el.color || 'var(--c-icon)' }} />;
    case 'countdown':
      return <CountdownDisplay target={el.date || `${config.couple.date}T${config.couple.time}`} timezone={el.timezone || config.couple.timezone} />;
    case 'timeline':
      return <TimelineView items={el.items || []} layout="vertical" />;
    case 'calendar':
      return <MiniCalendar date={el.date || config.couple.date} />;
    case 'map':
      return el.address ? (
        <iframe title="Bản đồ" src={mapsEmbedUrl(el.address)} className="w-full rounded-2xl border-0" style={{ height: el.height || 280 }} loading="lazy" />
      ) : (
        <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed text-sm opacity-60">Nhập địa chỉ bản đồ</div>
      );
    case 'qr':
      return <QrImage text={el.qrText || ''} />;
    case 'audio':
      return el.audioUrl ? (
        <div className="space-y-2 text-center">
          <Txt f={el.text} />
          <audio
            controls
            preload="none"
            src={el.audioUrl}
            className="w-full"
            onPlay={() => {
              if (mode === 'public') void music.pause(false);
            }}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed p-6 text-center text-sm opacity-60">Chọn file âm thanh</div>
      );
    case 'rsvp':
      return <RsvpForm d={sectionData('rsvp') as RsvpData} />;
    case 'guestbook':
      return <WishesBlock d={sectionData('wishes') as WishesData} />;
    case 'spacer':
      return <div style={{ height: el.height || 40 }} />;
    default:
      return null;
  }
}

export function CustomSection({ section }: { section: SectionOf<'custom'> }) {
  const { mode, selection, onSelect, onPatchElementBox } = useInv();

  const startDrag = (el: CanvasElement) => (e: RPE<HTMLDivElement>) => {
    if (mode !== 'editor') return;
    e.stopPropagation();
    onSelect?.({ sectionId: section.id, elementId: el.id });
    if (el.box.locked) return;
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = el.box.offsetX;
    const oy = el.box.offsetY;
    const target = e.currentTarget;
    let moved = false;
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) target.setPointerCapture(e.pointerId);
      moved = true;
      onPatchElementBox?.(section.id, el.id, { offsetX: Math.round(ox + dx), offsetY: Math.round(oy + dy) });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const els = section.data.elements;
  return (
    <SectionShell section={section}>
      <div className="relative">
        {els.map((el) => {
          if (el.box.hidden) return null;
          const sel = mode === 'editor' && selection?.elementId === el.id;
          const justify = el.box.align === 'left' ? 'flex-start' : el.box.align === 'right' ? 'flex-end' : 'center';
          return (
            <div key={el.id} className="flex" style={{ justifyContent: justify, marginTop: el.box.marginY, marginBottom: el.box.marginY }}>
              <div
                data-el
                onPointerDown={startDrag(el)}
                className={mode === 'editor' ? `${el.box.locked ? 'cursor-pointer' : 'cursor-move'} ${['rsvp', 'guestbook', 'album', 'map'].includes(el.type) ? '' : 'touch-none'}` : ''}
                style={{
                  width: `${el.box.width}%`,
                  transform: `translate(${el.box.offsetX}px, ${el.box.offsetY}px) rotate(${el.box.rotate}deg)`,
                  opacity: el.box.opacity,
                  zIndex: el.box.zIndex,
                  position: 'relative',
                  outline: sel ? '1.5px dashed #C98A97' : undefined,
                  outlineOffset: 4,
                }}
              >
                <ElementContent el={el} />
              </div>
            </div>
          );
        })}
        {!els.length && mode === 'editor' && <p className="py-10 text-center text-sm opacity-60">Section trống – thêm thành phần ở bảng bên trái.</p>}
      </div>
    </SectionShell>
  );
}
