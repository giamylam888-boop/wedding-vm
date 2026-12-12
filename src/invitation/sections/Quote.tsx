import type { SectionOf } from '../../config/types';
import { SectionShell, Txt } from '../primitives';
import { Branch, Cluster } from '../../components/art/Flowers';

export function QuoteSection({ section }: { section: SectionOf<'quote'> }) {
  const d = section.data;
  return (
    <SectionShell section={section}>
      <div className="flex flex-col items-center text-center">
        {d.ornament === 'flowers' && <Cluster className="mb-4 h-14 w-20" />}
        {d.ornament === 'branch' && <Branch className="mb-4 h-8 w-36" />}
        {d.ornament === 'heart' && (
          <svg viewBox="0 0 24 24" className="mb-4 h-6 w-6" fill="var(--c-decor)" aria-hidden>
            <path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z" />
          </svg>
        )}
        <Txt f={d.quote} as="blockquote" className="mx-auto max-w-[560px]" />
        <Txt f={d.author} className="mt-4" />
      </div>
    </SectionShell>
  );
}
