import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CountdownData, SectionOf, TextStyle } from '../../config/types';
import { remainingUntil, zonedToDate } from '../../lib/time';
import { SectionShell, Txt } from '../primitives';
import { useInv } from '../context';
import { textStyleToCss } from '../../lib/fonts';

export function useCountdown(target: string, tz: string) {
  const date = useMemo(() => zonedToDate(target, tz), [target, tz]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return remainingUntil(date, now);
}

export function CountdownDisplay({
  target,
  timezone,
  layout = 'cards',
  numberStyle,
  labelStyle,
  labels = { days: 'Ngày', hours: 'Giờ', minutes: 'Phút', seconds: 'Giây' },
  done,
}: {
  target: string;
  timezone: string;
  layout?: CountdownData['layout'];
  numberStyle?: TextStyle;
  labelStyle?: TextStyle;
  labels?: CountdownData['labels'];
  done?: ReactNode;
}) {
  const r = useCountdown(target, timezone);
  const { config, wide } = useInv();
  if (r.done) return <>{done ?? null}</>;
  const units: [number, string][] = [
    [r.days, labels.days],
    [r.hours, labels.hours],
    [r.minutes, labels.minutes],
    [r.seconds, labels.seconds],
  ];
  const num = textStyleToCss({ font: config.fonts.heading, size: 40, ...numberStyle }, config.customFonts, wide);
  const lab = textStyleToCss({ size: 10, letterSpacing: 0.24, transform: 'uppercase', ...labelStyle }, config.customFonts, wide);
  const pad = (n: number, i: number) => (i === 0 ? String(n) : String(n).padStart(2, '0'));

  if (layout === 'inline' || layout === 'minimal') {
    return (
      <div className="flex items-end justify-center gap-3 @md:gap-6" aria-live="off">
        {units.map(([v, l], i) => (
          <div key={l} className="flex items-end gap-3 @md:gap-6">
            <div className="text-center">
              <div className="tabular-nums leading-none" style={num}>
                {pad(v, i)}
              </div>
              <div className="mt-2" style={lab}>
                {l}
              </div>
            </div>
            {i < 3 && layout === 'inline' && (
              <span className="pb-6 text-2xl opacity-40" aria-hidden>
                ·
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[460px] grid-cols-4 gap-2.5 @md:gap-4">
      {units.map(([v, l], i) => (
        <div
          key={l}
          className={`flex aspect-[4/5] flex-col items-center justify-center ${layout === 'circles' ? 'aspect-square rounded-full' : 'rounded-[18px]'}`}
          style={{ background: 'color-mix(in srgb, var(--c-bg) 82%, transparent)', border: '1px solid var(--c-line)' }}
        >
          <div className="tabular-nums leading-none" style={num}>
            {pad(v, i)}
          </div>
          <div className="mt-2" style={lab}>
            {l}
          </div>
        </div>
      ))}
    </div>
  );
}

export function CountdownSection({ section }: { section: SectionOf<'countdown'> }) {
  const d = section.data;
  return (
    <SectionShell section={section}>
      <div className="text-center">
        <Txt f={d.title} as="h2" className="mb-3" />
        <Txt f={d.message} className="mx-auto mb-8 max-w-[520px]" />
        <CountdownDisplay
          target={d.target}
          timezone={d.timezone}
          layout={d.layout}
          numberStyle={d.numberStyle}
          labelStyle={d.labelStyle}
          labels={d.labels}
          done={<Txt f={d.doneMessage} as="p" className="py-6" />}
        />
      </div>
    </SectionShell>
  );
}
