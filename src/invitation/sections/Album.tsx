import useEmblaCarousel from 'embla-carousel-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { createPortal } from 'react-dom';
import type { AlbumData, AlbumPhoto, SectionOf } from '../../config/types';
import { Img, SectionShell, Txt, imgFilter } from '../primitives';
import { useInv } from '../context';
import { UiIcon } from '../../components/art/Icons';

// ---------------- Lightbox (toàn màn hình + pinch-to-zoom) ----------------
export function Lightbox({ photos, index, onClose }: { photos: AlbumPhoto[]; index: number; onClose: () => void }) {
  const [i, setI] = useState(index);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ dist: number; scale: number; x: number; y: number; px: number; py: number; t: number } | null>(null);
  const lastTap = useRef(0);
  const n = photos.length;

  const go = useCallback(
    (d: number) => {
      setI((v) => (v + d + n) % n);
      setScale(1);
      setPos({ x: 0, y: 0 });
    },
    [n],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [go, onClose]);

  const dist = () => {
    const ps = [...pointers.current.values()];
    return ps.length < 2 ? 0 : Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
  };

  const onDown = (e: RPE) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start.current = { dist: dist(), scale, x: pos.x, y: pos.y, px: e.clientX, py: e.clientY, t: Date.now() };
  };
  const onMove = (e: RPE) => {
    if (!pointers.current.has(e.pointerId) || !start.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size >= 2 && start.current.dist > 0) {
      const s = Math.max(1, Math.min(4, (start.current.scale * dist()) / start.current.dist));
      setScale(s);
      if (s === 1) setPos({ x: 0, y: 0 });
    } else if (scale > 1) {
      setPos({ x: start.current.x + (e.clientX - start.current.px), y: start.current.y + (e.clientY - start.current.py) });
    }
  };
  const onUp = (e: RPE) => {
    const st = start.current;
    const wasSingle = pointers.current.size === 1;
    pointers.current.delete(e.pointerId);
    if (!st || !wasSingle) return;
    const dx = e.clientX - st.px;
    const dy = e.clientY - st.py;
    if (scale === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
      return;
    }
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && Date.now() - st.t < 300) {
      const now = Date.now();
      if (now - lastTap.current < 320) {
        setScale((s) => (s > 1 ? 1 : 2.5));
        setPos({ x: 0, y: 0 });
        lastTap.current = 0;
      } else lastTap.current = now;
    }
  };

  const p = photos[i];
  return createPortal(
    <motion.div
      className="fixed inset-0 z-[100] flex flex-col bg-[rgba(20,16,14,.94)] text-white"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh"
    >
      <div className="flex items-center justify-between px-4 py-3 text-sm">
        <span className="tabular-nums opacity-80">
          {i + 1} / {n}
        </span>
        <div className="flex gap-1">
          <button className="rounded-full p-2.5 hover:bg-white/10" onClick={() => setScale((s) => Math.min(4, s + 0.75))} aria-label="Phóng to">
            <UiIcon name="zoomin" className="h-5 w-5" />
          </button>
          <button
            className="rounded-full p-2.5 hover:bg-white/10"
            onClick={() => {
              setScale(1);
              setPos({ x: 0, y: 0 });
            }}
            aria-label="Thu nhỏ"
          >
            <UiIcon name="zoomout" className="h-5 w-5" />
          </button>
          <button className="rounded-full p-2.5 hover:bg-white/10" onClick={onClose} aria-label="Đóng">
            <UiIcon name="close" className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div
        className="relative flex-1 touch-none select-none overflow-hidden"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={(e) => setScale((s) => Math.max(1, Math.min(4, s - e.deltaY * 0.002)))}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={p.id}
            src={p.image.url}
            alt={p.caption || ''}
            draggable={false}
            className="absolute inset-0 m-auto max-h-full max-w-full object-contain"
            style={{ filter: imgFilter(p.image), transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`, transition: pointers.current.size ? 'none' : 'transform .2s' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
        </AnimatePresence>
        {n > 1 && (
          <>
            <button className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 p-3 md:block" onClick={() => go(-1)} aria-label="Ảnh trước">
              <UiIcon name="left" className="h-5 w-5" />
            </button>
            <button className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 p-3 md:block" onClick={() => go(1)} aria-label="Ảnh sau">
              <UiIcon name="right" className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
      {p.caption && <p className="px-6 pb-5 pt-2 text-center text-sm opacity-85">{p.caption}</p>}
    </motion.div>,
    document.body,
  );
}

// ---------------- Carousel (Embla) ----------------
function Carousel({ d, film, onOpen }: { d: AlbumData; film?: boolean; onOpen: (i: number) => void }) {
  const [ref, api] = useEmblaCarousel({ loop: d.photos.length > 2, align: 'center', dragFree: !!film });
  const [sel, setSel] = useState(0);
  const hover = useRef(false);
  const { reducedMotion } = useInv();

  useEffect(() => {
    if (!api) return;
    const on = () => setSel(api.selectedScrollSnap());
    api.on('select', on);
    on();
    return () => {
      api.off('select', on);
    };
  }, [api]);

  useEffect(() => {
    if (!api || !d.autoplay || reducedMotion) return;
    const t = window.setInterval(() => {
      if (!hover.current && document.visibilityState === 'visible') api.scrollNext();
    }, Math.max(2, d.intervalSec) * 1000);
    const stop = () => (hover.current = true);
    api.on('pointerDown', stop);
    return () => {
      window.clearInterval(t);
      api.off('pointerDown', stop);
    };
  }, [api, d.autoplay, d.intervalSec, reducedMotion]);

  const slideW = film ? 'basis-[46%] @2xl:basis-[28%]' : 'basis-[80%] @2xl:basis-[46%]';
  return (
    <div className="relative" onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}>
      <div className={`overflow-hidden ${film ? 'bg-[#2b2522] py-5' : ''}`} ref={ref}>
        {film && <FilmHoles />}
        <div className="flex touch-pan-y" style={{ marginLeft: -d.gap, cursor: 'grab' }}>
          {d.photos.map((p, i) => (
            <div key={p.id} className={`min-w-0 shrink-0 grow-0 ${slideW}`} style={{ paddingLeft: d.gap }}>
              <button type="button" className="block w-full" onClick={() => onOpen(i)} aria-label={`Xem ảnh ${i + 1}`}>
                <Img img={p.image} className={`w-full ${film ? '' : 'rounded-[14px]'}`} style={{ aspectRatio: d.aspect === 'auto' ? '3/4' : d.aspect }} />
              </button>
              {d.showCaptions && p.caption && !film && <p className="mt-2 text-center text-[13px] opacity-75">{p.caption}</p>}
            </div>
          ))}
        </div>
        {film && <FilmHoles />}
      </div>
      {d.showArrows && d.photos.length > 1 && (
        <div className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
          <button className="pointer-events-auto rounded-full bg-white/85 p-2.5 shadow" style={{ color: 'var(--c-text)' }} onClick={() => api?.scrollPrev()} aria-label="Ảnh trước">
            <UiIcon name="left" />
          </button>
          <button className="pointer-events-auto rounded-full bg-white/85 p-2.5 shadow" style={{ color: 'var(--c-text)' }} onClick={() => api?.scrollNext()} aria-label="Ảnh sau">
            <UiIcon name="right" />
          </button>
        </div>
      )}
      {d.showDots && d.photos.length > 1 && <Dots n={d.photos.length} sel={sel} onGo={(i) => api?.scrollTo(i)} />}
    </div>
  );
}

function FilmHoles() {
  return (
    <div className="flex justify-between gap-3 overflow-hidden px-2 py-1.5" aria-hidden>
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} className="h-2.5 w-4 shrink-0 rounded-[2px] bg-[#f5efe9]/80" />
      ))}
    </div>
  );
}

function Dots({ n, sel, onGo }: { n: number; sel: number; onGo: (i: number) => void }) {
  if (n > 14) {
    return (
      <p className="mt-4 text-center text-xs tabular-nums tracking-widest opacity-70">
        {sel + 1} / {n}
      </p>
    );
  }
  return (
    <div className="mt-4 flex justify-center gap-1.5">
      {Array.from({ length: n }, (_, i) => (
        <button
          key={i}
          onClick={() => onGo(i)}
          aria-label={`Ảnh ${i + 1}`}
          className="h-2 rounded-full transition-all"
          style={{ width: i === sel ? 18 : 8, background: i === sel ? 'var(--c-accent)' : 'var(--c-line)' }}
        />
      ))}
    </div>
  );
}

// ---------------- Slideshow (crossfade) ----------------
function Slideshow({ d, onOpen }: { d: AlbumData; onOpen: (i: number) => void }) {
  const [i, setI] = useState(0);
  const { reducedMotion, config } = useInv();
  const n = d.photos.length;
  const paused = useRef(false);
  const sx = useRef<number | null>(null);
  useEffect(() => {
    if (!d.autoplay || reducedMotion || n < 2) return;
    const t = window.setInterval(() => !paused.current && setI((v) => (v + 1) % n), Math.max(2, d.intervalSec) * 1000);
    return () => window.clearInterval(t);
  }, [d.autoplay, d.intervalSec, n, reducedMotion]);
  const p = d.photos[Math.min(i, n - 1)];
  const fade = config.animations.imageCrossfade && !reducedMotion;
  return (
    <div>
      <div
        className="relative w-full touch-pan-y overflow-hidden"
        style={{ aspectRatio: d.aspect === 'auto' ? '4/5' : d.aspect }}
        onPointerDown={(e) => {
          sx.current = e.clientX;
          paused.current = true;
        }}
        onPointerUp={(e) => {
          const dx = sx.current === null ? 0 : e.clientX - sx.current;
          sx.current = null;
          if (Math.abs(dx) > 40) setI((v) => (v + (dx < 0 ? 1 : -1) + n) % n);
          else onOpen(i);
        }}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={p.id}
            className="absolute inset-0"
            initial={fade ? { opacity: 0, scale: 1.03 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={fade ? { opacity: 0 } : undefined}
            transition={{ duration: 1.1 }}
          >
            <Img img={p.image} className="h-full w-full" />
          </motion.div>
        </AnimatePresence>
        {d.showArrows && n > 1 && (
          <div className="absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
            <button
              className="rounded-full bg-white/85 p-2.5 shadow"
              style={{ color: 'var(--c-text)' }}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={() => setI((v) => (v - 1 + n) % n)}
              aria-label="Ảnh trước"
            >
              <UiIcon name="left" />
            </button>
            <button
              className="rounded-full bg-white/85 p-2.5 shadow"
              style={{ color: 'var(--c-text)' }}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={() => setI((v) => (v + 1) % n)}
              aria-label="Ảnh sau"
            >
              <UiIcon name="right" />
            </button>
          </div>
        )}
      </div>
      {d.showCaptions && p.caption && <p className="mt-3 text-center text-[13px] opacity-75">{p.caption}</p>}
      {d.showDots && n > 1 && <Dots n={n} sel={i} onGo={setI} />}
    </div>
  );
}

// ---------------- Lưới ----------------
function Grid({ d, onOpen }: { d: AlbumData; onOpen: (i: number) => void }) {
  if (d.mode === 'masonry') {
    return (
      <div className="columns-2 @2xl:columns-3" style={{ columnGap: d.gap }}>
        {d.photos.map((p, i) => (
          <button key={p.id} className="mb-3 block w-full break-inside-avoid" style={{ marginBottom: d.gap }} onClick={() => onOpen(i)}>
            <img
              src={p.image.url}
              alt={p.caption || ''}
              loading="lazy"
              decoding="async"
              className="w-full rounded-[10px]"
              style={{ filter: imgFilter(p.image) }}
            />
          </button>
        ))}
      </div>
    );
  }
  if (d.mode === 'polaroid') {
    return (
      <div className="grid grid-cols-2 gap-5 @2xl:grid-cols-3">
        {d.photos.map((p, i) => (
          <button
            key={p.id}
            onClick={() => onOpen(i)}
            className="bg-white p-2.5 pb-9 text-left shadow-[0_14px_30px_-18px_rgba(60,40,30,.45)]"
            style={{ transform: `rotate(${((i * 37) % 7) - 3}deg)` }}
          >
            <Img img={p.image} className="aspect-square w-full" />
            {d.showCaptions && p.caption && <span className="mt-2 block text-center font-[cursive] text-[13px] text-stone-600">{p.caption}</span>}
          </button>
        ))}
      </div>
    );
  }
  // editorial
  return (
    <div className="grid grid-cols-2 @2xl:grid-cols-6" style={{ gap: d.gap }}>
      {d.photos.map((p, i) => {
        const big = i % 5 === 0;
        return (
          <button
            key={p.id}
            onClick={() => onOpen(i)}
            className={big ? 'col-span-2 @2xl:col-span-4 @2xl:row-span-2' : 'col-span-1 @2xl:col-span-2'}
          >
            <Img img={p.image} className="h-full w-full" style={{ aspectRatio: big ? '4/3' : '3/4' }} />
          </button>
        );
      })}
    </div>
  );
}

export function AlbumView({ d }: { d: AlbumData }) {
  const [open, setOpen] = useState<number | null>(null);
  const { mode } = useInv();
  if (!d.photos.length) {
    return (
      <div className="mx-6 rounded-2xl border border-dashed p-10 text-center text-sm opacity-70" style={{ borderColor: 'var(--c-line)' }}>
        {mode === 'editor' ? 'Chưa có ảnh – tải ảnh lên trong bảng thuộc tính của Album.' : 'Album đang được cập nhật.'}
      </div>
    );
  }
  const onOpen = (i: number) => setOpen(i);
  return (
    <>
      {d.mode === 'carousel' && <Carousel d={d} onOpen={onOpen} />}
      {d.mode === 'film' && <Carousel d={d} film onOpen={onOpen} />}
      {d.mode === 'slideshow' && <Slideshow d={d} onOpen={onOpen} />}
      {(d.mode === 'editorial' || d.mode === 'masonry' || d.mode === 'polaroid') && (
        <div className="px-5">
          <Grid d={d} onOpen={onOpen} />
        </div>
      )}
      <AnimatePresence>{open !== null && <Lightbox photos={d.photos} index={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  );
}

export function AlbumSection({ section }: { section: SectionOf<'album'> }) {
  const d = section.data;
  return (
    <SectionShell section={section}>
      <div className="mb-8 px-6 text-center">
        <Txt f={d.title} as="h2" />
        <Txt f={d.subtitle} className="mt-3" />
      </div>
      <AlbumView d={d} />
    </SectionShell>
  );
}
