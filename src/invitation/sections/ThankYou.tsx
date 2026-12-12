import type { SectionOf } from '../../config/types';
import { Img, Reveal, SectionShell, Txt } from '../primitives';
import { CornerBouquet, FloralDivider } from '../../components/art/Flowers';

export function ThankYouSection({ section }: { section: SectionOf<'thankyou'> }) {
  const d = section.data;
  return (
    <SectionShell section={section} full>
      <div className="relative">
        {d.image?.url && (
          <div
            className="relative h-[62svh] min-h-[360px] w-full"
            style={{
              WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 22%, #000 62%, transparent 100%)',
              maskImage: 'linear-gradient(to bottom, transparent 0%, #000 22%, #000 62%, transparent 100%)',
            }}
          >
            <Img img={d.image} className="h-full w-full" />
          </div>
        )}
        <div className={`relative mx-auto max-w-[620px] px-7 pb-16 text-center ${d.image?.url ? '-mt-24' : 'pt-20'}`}>
          <CornerBouquet className="pointer-events-none absolute -left-4 bottom-4 -z-10 h-28 w-28 -scale-y-100 opacity-70" />
          <CornerBouquet flip className="pointer-events-none absolute -right-4 bottom-4 -z-10 h-28 w-28 -scale-y-100 opacity-70" />
          <Reveal animation="fadeUp">
            <Txt f={d.message} />
            <FloralDivider className="mx-auto my-8 w-2/3" />
            <Txt f={d.signature} as="p" />
            <Txt f={d.footerNote} className="mt-10 opacity-70" />
          </Reveal>
        </div>
      </div>
    </SectionShell>
  );
}
