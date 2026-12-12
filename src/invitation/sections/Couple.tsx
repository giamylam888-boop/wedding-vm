import type { CoupleLayout, Person, SectionOf } from '../../config/types';
import { Img, SectionShell, Txt, Reveal } from '../primitives';
import { Branch, CornerBouquet } from '../../components/art/Flowers';
import { useInv } from '../context';

function Photo({ p, layout, tilt = 0 }: { p: Person; layout: CoupleLayout; tilt?: number }) {
  switch (layout) {
    case 'polaroid':
      return (
        <div className="mx-auto w-[78%] bg-white p-3 pb-12 shadow-[0_18px_40px_-22px_rgba(60,40,30,.45)]" style={{ transform: `rotate(${tilt}deg)` }}>
          <Img img={p.photo} className="aspect-[4/5] w-full" placeholder="Ảnh chân dung" />
        </div>
      );
    case 'arch':
      return <Img img={p.photo} className="mx-auto aspect-[3/4] w-[82%] rounded-t-full" placeholder="Ảnh chân dung" />;
    case 'floral':
      return (
        <div className="relative mx-auto w-[82%]">
          <Img img={p.photo} className="aspect-square w-full rounded-full" placeholder="Ảnh chân dung" />
          <CornerBouquet className="pointer-events-none absolute -left-6 -top-6 h-24 w-24" />
          <CornerBouquet flip className="pointer-events-none absolute -bottom-6 -right-6 h-24 w-24 rotate-180" />
        </div>
      );
    case 'editorial':
      return <Img img={p.photo} className="aspect-[3/4] w-full" placeholder="Ảnh chân dung" />;
    default:
      return <Img img={p.photo} className="mx-auto aspect-[4/5] w-[88%] rounded-[18px]" placeholder="Ảnh chân dung" />;
  }
}

function Info({ p, align = 'center' }: { p: Person; align?: 'left' | 'center' | 'right' }) {
  return (
    <div className="mt-5 space-y-1.5" style={{ textAlign: align }}>
      <Txt f={p.role} />
      <Txt f={p.fullName} as="h3" />
      <Txt f={p.nickname} />
      <Txt f={p.family} className="opacity-85" />
      <Txt f={p.intro} className="pt-2" />
    </div>
  );
}

export function CoupleSection({ section }: { section: SectionOf<'couple'> }) {
  const d = section.data;
  const { wide } = useInv();
  const people = d.groomFirst ? [d.groom, d.bride] : [d.bride, d.groom];
  const layout = d.layout;

  if (layout === 'alternate' || layout === 'editorial') {
    return (
      <SectionShell section={section}>
        <Txt f={d.title} as="h2" className="mb-10 text-center" />
        <div className="space-y-14">
          {people.map((p, i) => {
            const reverse = i % 2 === 1;
            return (
              <Reveal key={i} animation="fadeUp" delay={i * 0.1}>
                <div className={`grid items-center gap-6 @2xl:grid-cols-2 ${reverse ? '@2xl:[&>*:first-child]:order-2' : ''}`}>
                  <Photo p={p} layout={layout} />
                  <Info p={p} align={wide ? (reverse ? 'right' : 'left') : 'center'} />
                </div>
              </Reveal>
            );
          })}
        </div>
      </SectionShell>
    );
  }

  return (
    <SectionShell section={section}>
      <Txt f={d.title} as="h2" className="mb-10 text-center" />
      <div className="grid grid-cols-1 items-start gap-10 @xl:grid-cols-[1fr_auto_1fr] @xl:gap-4">
        <Reveal animation="fadeUp">
          <Photo p={people[0]} layout={layout} tilt={-2.5} />
          <Info p={people[0]} />
        </Reveal>
        <div className="flex items-center justify-center @xl:h-full">
          <div className="flex flex-col items-center">
            <Branch className="h-6 w-20 opacity-70" />
            <Txt f={d.connector} />
          </div>
        </div>
        <Reveal animation="fadeUp" delay={0.12}>
          <Photo p={people[1]} layout={layout} tilt={2.5} />
          <Info p={people[1]} />
        </Reveal>
      </div>
    </SectionShell>
  );
}
