import type { SectionOf, TextStyle, TimelineData, TimelineItem } from '../../config/types';
import { HandIcon } from '../../components/art/Icons';
import { Reveal, SectionShell, Txt } from '../primitives';
import { useInv } from '../context';
import { textStyleToCss } from '../../lib/fonts';

function Icon({ it, size = 56 }: { it: TimelineItem; size?: number }) {
  if (it.customIcon) {
    return <img src={it.customIcon} alt="" className="object-contain" style={{ width: size, height: size }} loading="lazy" />;
  }
  return <HandIcon name={it.icon} style={{ width: size, height: size, color: 'var(--c-icon)' }} title={it.title} />;
}

export function TimelineView({
  items,
  layout,
  timeStyle,
  itemTitleStyle,
  descStyle,
}: {
  items: TimelineItem[];
  layout: TimelineData['layout'];
  timeStyle?: TextStyle;
  itemTitleStyle?: TextStyle;
  descStyle?: TextStyle;
}) {
  const { config, wide } = useInv();
  const ts = textStyleToCss({ font: config.fonts.heading, size: 20, weight: 600, ...timeStyle }, config.customFonts, wide);
  const ti = textStyleToCss({ size: 15, weight: 500, ...itemTitleStyle }, config.customFonts, wide);
  const ds = textStyleToCss({ size: 13, ...descStyle }, config.customFonts, wide);

  if (layout === 'horizontal') {
    return (
      <div className="relative">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 @lg:grid-cols-3 @3xl:grid-cols-5">
          {items.map((it, i) => (
            <Reveal key={it.id} animation="fadeUp" delay={(i % 5) * 0.06} className="flex flex-col items-center text-center">
              <Icon it={it} />
              <div className="mt-2" style={ts}>
                {it.time}
              </div>
              <div className="mt-0.5" style={ti}>
                {it.title}
              </div>
              {it.description && (
                <div className="mt-1 opacity-75" style={ds}>
                  {it.description}
                </div>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    );
  }

  if (layout === 'zigzag') {
    return (
      <div className="relative mx-auto max-w-[560px]">
        <div className="absolute bottom-6 left-1/2 top-6 w-px -translate-x-1/2" style={{ background: 'var(--c-line)' }} />
        {items.map((it, i) => {
          const left = i % 2 === 0;
          return (
            <Reveal key={it.id} animation="fadeUp" delay={0.04} className="relative grid grid-cols-[1fr_64px_1fr] items-center gap-2 py-3">
              <div className={left ? 'text-right' : ''}>
                {left && (
                  <>
                    <div style={ts}>{it.time}</div>
                    <div style={ti}>{it.title}</div>
                    {it.description && <div className="opacity-75" style={ds}>{it.description}</div>}
                  </>
                )}
              </div>
              <div className="relative z-[1] flex justify-center rounded-full" style={{ background: 'var(--c-bg)' }}>
                <Icon it={it} size={52} />
              </div>
              <div className={left ? '' : 'text-left'}>
                {!left && (
                  <>
                    <div style={ts}>{it.time}</div>
                    <div style={ti}>{it.title}</div>
                    {it.description && <div className="opacity-75" style={ds}>{it.description}</div>}
                  </>
                )}
              </div>
            </Reveal>
          );
        })}
      </div>
    );
  }

  // vertical
  return (
    <div className="relative mx-auto max-w-[440px]">
      <div className="absolute bottom-8 left-[27px] top-8 w-px" style={{ background: 'var(--c-line)' }} />
      {items.map((it, i) => (
        <Reveal key={it.id} animation="fadeUp" delay={0.04 * (i % 3)} className="relative flex items-center gap-5 py-2.5 text-left">
          <div className="relative z-[1] shrink-0 rounded-full" style={{ background: 'var(--c-bg)' }}>
            <Icon it={it} />
          </div>
          <div className="min-w-0">
            <div style={ts}>{it.time}</div>
            <div style={ti}>{it.title}</div>
            {it.description && (
              <div className="mt-0.5 opacity-75" style={ds}>
                {it.description}
              </div>
            )}
          </div>
        </Reveal>
      ))}
    </div>
  );
}

export function TimelineSection({ section }: { section: SectionOf<'timeline'> }) {
  const d = section.data;
  return (
    <SectionShell section={section}>
      <div className="mb-10 text-center">
        <Txt f={d.title} as="h2" />
        <Txt f={d.subtitle} className="mt-3" />
      </div>
      <TimelineView items={d.items} layout={d.layout} timeStyle={d.timeStyle} itemTitleStyle={d.itemTitleStyle} descStyle={d.descStyle} />
    </SectionShell>
  );
}
