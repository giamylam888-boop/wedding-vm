import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useInv } from './context';
import { Btn, Txt } from './primitives';
import { CornerBouquet, Cluster } from '../components/art/Flowers';
import { textStyleToCss } from '../lib/fonts';
import { music } from '../lib/audio';
import { mix } from '../config/themes';

type Stage = 'closed' | 'opening' | 'rising' | 'letter' | 'leaving';

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.25  0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

export function paperBackground(color: string, texture: 'linen' | 'cotton' | 'smooth'): CSSProperties {
  if (texture === 'smooth') return { backgroundColor: color };
  if (texture === 'linen') {
    return {
      backgroundColor: color,
      backgroundImage: `${NOISE}, repeating-linear-gradient(0deg, rgba(120,100,80,.035) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(120,100,80,.03) 0 1px, transparent 1px 4px)`,
    };
  }
  return { backgroundColor: color, backgroundImage: NOISE };
}

export function WaxSeal({
  color,
  shape,
  initials,
  initialsColor,
  size = 76,
}: {
  color: string;
  shape: 'heart' | 'circle' | 'flower';
  initials: string;
  initialsColor: string;
  size?: number;
}) {
  const dark = mix(color, '#3a2020', 0.28);
  const light = mix(color, '#ffffff', 0.45);
  const id = `seal-${shape}-${color.replace('#', '')}`;
  const outer =
    shape === 'heart'
      ? 'M50 90C50 90 9 66 9 37 9 23 19 12 32 12c8 0 14 4 18 10 4-6 10-10 18-10 13 0 23 11 23 25 0 29-41 53-41 53z'
      : shape === 'flower'
        ? Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            const x = 50 + Math.cos(a) * 34;
            const y = 50 + Math.sin(a) * 34;
            return `M${x.toFixed(1)} ${y.toFixed(1)}m-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0`;
          }).join(' ') + ' M50 50m-36 0a36 36 0 1 0 72 0a36 36 0 1 0 -72 0'
        : 'M50 50m-42 0a42 42 0 1 0 84 0a42 42 0 1 0 -84 0';
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ filter: 'drop-shadow(0 3px 4px rgba(90,40,40,.25))' }} aria-hidden>
      <defs>
        <radialGradient id={id} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor={light} />
          <stop offset="45%" stopColor={color} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
        <filter id={`${id}-r`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="3" />
        </filter>
      </defs>
      <path d={outer} fill={`url(#${id})`} filter={`url(#${id}-r)`} />
      {shape === 'heart' ? (
        <path
          d="M50 78C50 78 20 60 20 39c0-9 6.5-16 15-16 6 0 11 3.5 15 9 4-5.5 9-9 15-9 8.5 0 15 7 15 16 0 21-30 39-30 39z"
          fill="none"
          stroke={dark}
          strokeOpacity=".35"
          strokeWidth="1.6"
        />
      ) : (
        <circle cx="50" cy="50" r="27" fill="none" stroke={dark} strokeOpacity=".35" strokeWidth="1.6" />
      )}
      <text
        x="50"
        y={shape === 'heart' ? 52 : 56}
        textAnchor="middle"
        fontFamily='"Cormorant Garamond", serif'
        fontSize={initials.length > 5 ? 13 : 17}
        fontWeight={600}
        fill={initialsColor}
        style={{ letterSpacing: '.04em' }}
      >
        {initials}
      </text>
      <ellipse cx="36" cy="30" rx="9" ry="4" fill="#fff" opacity=".22" transform="rotate(-30 36 30)" />
    </svg>
  );
}

export function Envelope({ onOpened, inline = false }: { onOpened: () => void; inline?: boolean }) {
  const { config, guest, reducedMotion, mode, wide } = useInv();
  const env = config.envelope;
  const [stage, setStage] = useState<Stage>('closed');
  const k = Math.max(0.4, Math.min(2.5, env.speed || 1));
  const animOn = config.animations.envelope && !reducedMotion && env.effect !== 'instant';
  const effect = animOn ? env.effect : 'instant';

  // Trong editor, thay đổi cấu hình → quay lại trạng thái đóng để xem lại
  useEffect(() => {
    if (mode === 'editor') setStage('closed');
  }, [mode, env.effect, env.sealShape]);

  const open = () => {
    if (stage !== 'closed') return;
    // Phát nhạc ngay trong thao tác chạm (đáp ứng chính sách autoplay)
    if (mode === 'public') void music.play();
    if (effect === 'instant') return setStage('letter');
    if (effect === 'fade') return setStage('letter');
    setStage('opening');
    window.setTimeout(() => setStage('rising'), 1000 * k);
    window.setTimeout(() => setStage('letter'), 2300 * k);
  };

  const proceed = () => {
    setStage('leaving');
    window.setTimeout(onOpened, effect === 'instant' ? 0 : 700);
  };

  const guestName = guest?.displayName || env.guestFallback;
  const flapOpen = stage !== 'closed';
  const showLetterCard = stage === 'letter' || stage === 'leaving';

  const W = wide ? 440 : 330;

  return (
    <motion.div
      className={`${inline ? 'relative min-h-[640px]' : 'fixed inset-0 z-[60]'} flex items-center justify-center overflow-hidden`}
      style={{ background: env.background, paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      animate={{ opacity: stage === 'leaving' ? 0 : 1 }}
      transition={{ duration: effect === 'instant' ? 0 : 0.7 }}
      role="dialog"
      aria-label="Thiệp mời"
    >
      {env.showFlowers && (
        <>
          <CornerBouquet className="pointer-events-none absolute -left-10 -top-10 h-56 w-56 opacity-90 md:h-72 md:w-72" />
          <CornerBouquet flip className="pointer-events-none absolute -bottom-12 -right-10 h-56 w-56 rotate-180 opacity-80 md:h-72 md:w-72" />
          <Cluster className="pointer-events-none absolute bottom-[12%] left-[6%] h-14 w-20 opacity-60" />
        </>
      )}

      {/* ---------- Phong thư ---------- */}
      <AnimatePresence>
        {!showLetterCard && (
          <motion.div
            key="env"
            className="relative"
            style={{ width: W, aspectRatio: '3 / 2', perspective: 1400 }}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 120, transition: { duration: 0.8 * k } }}
            transition={{ duration: 0.9 }}
          >
            <button
              type="button"
              onClick={open}
              aria-label={env.hint.text || 'Mở thư'}
              className="absolute inset-0 z-50 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-4"
              style={{ outlineColor: 'var(--c-accent)' }}
            />
            {/* mặt sau + lớp lót */}
            <div className="absolute inset-0 rounded-[6px]" style={{ ...paperBackground(env.paperColor, env.paperTexture), boxShadow: '0 30px 60px -30px rgba(90,60,50,.45), 0 2px 6px rgba(90,60,50,.08)' }} />
            <div
              className="absolute inset-x-[2%] top-[2%] h-[56%]"
              style={{ background: env.linerColor, opacity: 0.55, clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
            />
            {/* lá thư bên trong */}
            <motion.div
              className="absolute inset-x-[7%] top-[7%] z-10 flex h-[86%] flex-col items-center justify-start rounded-[4px] pt-[7%] text-center"
              style={{ ...paperBackground(env.letterColor, 'cotton'), boxShadow: '0 4px 14px -8px rgba(80,60,50,.4)' }}
              animate={{ y: stage === 'rising' ? '-58%' : '0%' }}
              transition={{ duration: 1.1 * k, ease: [0.25, 0.8, 0.3, 1] }}
            >
              <Txt f={env.title} />
              <Cluster className="mt-1 h-7 w-10 opacity-70" />
            </motion.div>
            {/* túi trước */}
            <svg viewBox="0 0 300 200" className="absolute inset-0 z-20 h-full w-full" preserveAspectRatio="none" aria-hidden>
              <defs>
                <linearGradient id="pocket" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#000" stopOpacity="0.02" />
                  <stop offset="1" stopColor="#000" stopOpacity="0.07" />
                </linearGradient>
              </defs>
              <path d="M0 4 L150 108 L300 4 L300 196 Q300 200 296 200 L4 200 Q0 200 0 196 Z" fill={env.paperColor} />
              <path d="M0 4 L150 108 L300 4 L300 196 Q300 200 296 200 L4 200 Q0 200 0 196 Z" fill="url(#pocket)" />
              <path d="M0 200 L132 116 M300 200 L168 116" stroke="#7a6050" strokeOpacity=".12" strokeWidth="1" fill="none" />
              <path d="M2 6 L150 109 L298 6" stroke="#7a6050" strokeOpacity=".1" strokeWidth="1" fill="none" />
            </svg>
            {/* nắp thư */}
            <motion.div
              className="absolute inset-x-0 top-0 h-[60%]"
              style={{ transformOrigin: 'top center', transformStyle: 'preserve-3d', zIndex: flapOpen && stage !== 'opening' ? 5 : 30 }}
              animate={{ rotateX: flapOpen ? 180 : 0 }}
              transition={{ duration: 0.9 * k, ease: [0.45, 0.05, 0.3, 1], delay: 0.25 * k }}
            >
              <div
                className="absolute inset-0"
                style={{
                  ...paperBackground(env.paperColor, env.paperTexture),
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  backfaceVisibility: 'hidden',
                  filter: 'drop-shadow(0 2px 2px rgba(0,0,0,.08))',
                  backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,.05)), ${(paperBackground(env.paperColor, env.paperTexture).backgroundImage as string) || 'none'}`,
                }}
              />
              <div
                className="absolute inset-0"
                style={{ background: env.linerColor, clipPath: 'polygon(0 0, 100% 0, 50% 100%)', transform: 'rotateX(180deg)', backfaceVisibility: 'hidden' }}
              />
            </motion.div>
            {/* sáp niêm phong */}
            <motion.div
              className="pointer-events-none absolute left-1/2 top-[60%] z-40 -translate-x-1/2 -translate-y-1/2"
              animate={
                flapOpen
                  ? { rotate: [0, -8, 6, 0], scale: [1, 1.06, 0.9], opacity: [1, 1, 0], y: [0, 0, 16] }
                  : { rotate: 0, scale: 1, opacity: 1, y: 0 }
              }
              transition={{ duration: 0.7 * k }}
            >
              <WaxSeal color={env.sealColor} shape={env.sealShape} initials={env.initials} initialsColor={env.initialsColor} size={wide ? 86 : 72} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* dòng hướng dẫn */}
      <AnimatePresence>
        {stage === 'closed' && (
          <motion.div
            className="pointer-events-none absolute left-0 right-0 text-center"
            style={{ top: `calc(50% + ${(W / 3) + 34}px)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.45, 1, 0.45] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.4, repeat: Infinity }}
          >
            <Txt f={env.hint} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- Lá thư mở rộng ---------- */}
      <AnimatePresence>
        {showLetterCard && (
          <motion.div
            key="letter"
            className="relative z-50 mx-5 flex max-h-[88vh] w-full max-w-[420px] flex-col items-center overflow-y-auto rounded-[6px] px-7 py-10 text-center"
            style={{ ...paperBackground(env.letterColor, 'cotton'), boxShadow: '0 40px 80px -40px rgba(80,55,45,.45)' }}
            initial={effect === 'instant' ? false : { opacity: 0, y: 60, scale: 0.86 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9 * k, ease: [0.22, 0.61, 0.36, 1] }}
          >
            <CornerBouquet className="pointer-events-none absolute -left-5 -top-5 h-24 w-24 opacity-80" />
            <CornerBouquet flip className="pointer-events-none absolute -bottom-6 -right-5 h-24 w-24 rotate-180 opacity-70" />
            <Stagger k={k} on={effect !== 'instant' && config.animations.letterReveal && !reducedMotion}>
              <Txt f={env.title} className="mb-5" />
              <Txt f={env.invitePrefix} className="mb-2" />
              <p className="mb-3" style={textStyleToCss(env.guestStyle, config.customFonts, wide)}>
                {guestName}
              </p>
              <Txt f={env.inviteLine} className="mb-3" />
              <Txt f={env.couple} className="mb-3" />
              <Txt f={env.date} className="mb-8" />
              <Btn onClick={proceed} className="mx-auto">
                <span style={textStyleToCss(env.cta.style, config.customFonts)}>{env.cta.text}</span>
              </Btn>
            </Stagger>
          </motion.div>
        )}
      </AnimatePresence>

      {inline && stage !== 'closed' && (
        <button
          type="button"
          className="absolute bottom-3 right-3 z-[70] rounded-full bg-white/90 px-3 py-1.5 text-xs text-stone-600 shadow"
          onClick={() => setStage('closed')}
        >
          ↺ Xem lại hiệu ứng
        </button>
      )}
    </motion.div>
  );
}

function Stagger({ children, k, on }: { children: ReactNode; k: number; on: boolean }) {
  const items = Array.isArray(children) ? children : [children];
  if (!on) return <>{items}</>;
  return (
    <>
      {items.map((c, i) => (
        <motion.div
          key={i}
          className="w-full"
          initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ delay: (0.35 + i * 0.12) * k, duration: 0.7 * k }}
        >
          {c}
        </motion.div>
      ))}
    </>
  );
}
