import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { GuestInvite, Section, WeddingConfig } from '../config/types';
import { Ctx, type InvitationCtx, type RenderMode, type Selection } from './context';
import { themeVars } from '../config/themes';
import { ensureConfigFonts, fontStack } from '../lib/fonts';
import { music, type MusicState } from '../lib/audio';
import { Envelope } from './Envelope';
import { HeroSection } from './sections/Hero';
import { CoupleSection } from './sections/Couple';
import { EventsSection } from './sections/Events';
import { CountdownSection } from './sections/Countdown';
import { TimelineSection } from './sections/Timeline';
import { QuoteSection } from './sections/Quote';
import { AlbumSection } from './sections/Album';
import { RsvpSection, WishesSection } from './sections/Forms';
import { GiftSection } from './sections/Gift';
import { ThankYouSection } from './sections/ThankYou';
import { CustomSection } from './sections/Custom';

export function SectionView({ section }: { section: Section }) {
  switch (section.type) {
    case 'hero':
      return <HeroSection section={section} />;
    case 'couple':
      return <CoupleSection section={section} />;
    case 'events':
      return <EventsSection section={section} />;
    case 'countdown':
      return <CountdownSection section={section} />;
    case 'timeline':
      return <TimelineSection section={section} />;
    case 'quote':
      return <QuoteSection section={section} />;
    case 'album':
      return <AlbumSection section={section} />;
    case 'wishes':
      return <WishesSection section={section} />;
    case 'rsvp':
      return <RsvpSection section={section} />;
    case 'gift':
      return <GiftSection section={section} />;
    case 'thankyou':
      return <ThankYouSection section={section} />;
    case 'custom':
      return <CustomSection section={section} />;
    default:
      return null;
  }
}

function useReducedMotion() {
  const [r, setR] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setR(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return r;
}

export function MusicButton({ inline = false }: { inline?: boolean }) {
  const [s, setS] = useState<MusicState>(music.state);
  useEffect(() => music.subscribe(setS), []);
  if (!s.ready) return null;
  return (
    <div
      className={`${inline ? 'absolute' : 'fixed'} z-[55] flex items-center gap-2`}
      style={{ right: 'max(14px, env(safe-area-inset-right))', bottom: 'max(16px, env(safe-area-inset-bottom))' }}
    >
      <AnimatePresence>
        {s.blocked && !s.playing && (
          <motion.span
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-full px-3 py-1.5 text-[12px] shadow"
            style={{ background: 'var(--c-bg)', color: 'var(--c-text)' }}
          >
            Chạm để bật nhạc
          </motion.span>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => music.toggle()}
        aria-label={s.playing ? 'Tắt nhạc' : 'Bật nhạc'}
        aria-pressed={s.playing}
        className="flex h-12 w-12 items-center justify-center rounded-full shadow-[0_8px_24px_-10px_rgba(60,40,30,.5)] backdrop-blur"
        style={{ background: 'color-mix(in srgb, var(--c-bg) 86%, transparent)', color: 'var(--c-accent)', border: '1px solid var(--c-line)' }}
      >
        <svg viewBox="0 0 24 24" className={`h-6 w-6 ${s.playing ? 'animate-[spin_6s_linear_infinite]' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2.2" />
          <path d="M12 3a9 9 0 0 1 7.8 4.5" opacity=".5" />
        </svg>
        {!s.playing && <span className="absolute h-[2px] w-7 rotate-45 rounded" style={{ background: 'currentColor' }} />}
      </button>
    </div>
  );
}

export interface InvitationProps {
  config: WeddingConfig;
  mode: RenderMode;
  guest?: GuestInvite | null;
  canSubmit: boolean;
  submitBlockedReason?: string;
  selection?: Selection;
  onSelect?: InvitationCtx['onSelect'];
  onPatchLayer?: InvitationCtx['onPatchLayer'];
  onPatchElementBox?: InvitationCtx['onPatchElementBox'];
  /** Editor: hiển thị phong thư như một khối xem trước */
  showEnvelopeInline?: boolean;
  forceWide?: boolean;
}

export function Invitation(props: InvitationProps) {
  const { config, mode } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const reducedMotion = useReducedMotion();
  const [opened, setOpened] = useState(!config.envelope.enabled || mode === 'editor');

  useEffect(() => {
    ensureConfigFonts(config);
  }, [config]);

  useEffect(() => {
    if (mode === 'public') music.configure(config.music);
  }, [mode, config.music]);

  // Không dùng phong thư → phát nhạc ở lần chạm đầu tiên của khách
  useEffect(() => {
    if (mode !== 'public' || config.envelope.enabled || !config.music.url) return;
    const first = () => {
      void music.play();
      window.removeEventListener('pointerdown', first);
    };
    window.addEventListener('pointerdown', first);
    return () => window.removeEventListener('pointerdown', first);
  }, [mode, config.envelope.enabled, config.music.url]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWide(e.contentRect.width >= 768));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (mode !== 'public') return;
    document.documentElement.style.scrollBehavior = config.animations.smoothScroll && !reducedMotion ? 'smooth' : 'auto';
    document.documentElement.style.background = config.theme.background;
  }, [mode, config.animations.smoothScroll, config.theme.background, reducedMotion]);

  // Khóa cuộn khi phong thư đang hiển thị
  useEffect(() => {
    if (mode !== 'public' || opened) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mode, opened]);

  const ctx: InvitationCtx = useMemo(
    () => ({
      config,
      mode,
      guest: props.guest ?? null,
      canSubmit: props.canSubmit,
      submitBlockedReason: props.submitBlockedReason,
      wide: props.forceWide ?? wide,
      reducedMotion,
      selection: props.selection,
      onSelect: props.onSelect,
      onPatchLayer: props.onPatchLayer,
      onPatchElementBox: props.onPatchElementBox,
    }),
    [config, mode, props.guest, props.canSubmit, props.submitBlockedReason, wide, props.forceWide, reducedMotion, props.selection, props.onSelect, props.onPatchLayer, props.onPatchElementBox],
  );

  const style = {
    ...themeVars(config.theme),
    background: 'var(--c-bg)',
    color: 'var(--c-text)',
    fontFamily: fontStack(config.fonts.body, config.customFonts),
    fontSize: config.fonts.baseSize,
    '--font-heading': fontStack(config.fonts.heading, config.customFonts),
    '--font-script': fontStack(config.fonts.script, config.customFonts),
  } as CSSProperties;

  const envSelected = mode === 'editor' && props.selection?.sectionId === 'envelope';

  return (
    <Ctx.Provider value={ctx}>
      <div id="inv-root" ref={rootRef} className="@container relative min-h-full w-full overflow-x-clip antialiased" style={style}>
        {mode === 'public' && config.envelope.enabled && !opened && (
          <Envelope
            onOpened={() => {
              setOpened(true);
              window.scrollTo({ top: 0 });
            }}
          />
        )}
        {mode === 'editor' && config.envelope.enabled && props.showEnvelopeInline !== false && (
          <div
            onClickCapture={() => props.onSelect?.({ sectionId: 'envelope' })}
            style={{ outline: envSelected ? '2px solid #C98A97' : undefined, outlineOffset: -2 }}
          >
            <Envelope inline onOpened={() => undefined} />
          </div>
        )}
        <main aria-hidden={mode === 'public' && !opened ? true : undefined}>
          {config.sections
            .filter((s) => !s.hidden)
            .map((s) => (
              <SectionView key={s.id} section={s} />
            ))}
        </main>
        {mode === 'public' && opened && config.music.showButton && <MusicButton />}
      </div>
    </Ctx.Provider>
  );
}
