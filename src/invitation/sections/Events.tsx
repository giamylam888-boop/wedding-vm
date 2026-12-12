import type { SectionOf, WeddingEvent } from '../../config/types';
import { Btn, Img, Reveal, SectionShell, Txt } from '../primitives';
import { useInv } from '../context';
import {
  downloadIcs,
  formatDateVi,
  googleCalendarUrl,
  mapsDirectionsUrl,
  mapsEmbedUrl,
  mapsSearchUrl,
  monthGrid,
  parseIsoDate,
  weekdayVi,
  zonedToDate,
} from '../../lib/time';
import { UiIcon } from '../../components/art/Icons';
import { FloralDivider } from '../../components/art/Flowers';
import { useState, type ReactNode } from 'react';

export function MiniCalendar({ date, title }: { date: string; title?: ReactNode }) {
  const p = parseIsoDate(date);
  if (!p) return null;
  const cells = monthGrid(p.y, p.m);
  const heads = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  return (
    <div className="mx-auto w-full max-w-[340px]">
      {title}
      <div className="mt-4 grid grid-cols-7 gap-y-2 text-center text-[13px]">
        {heads.map((h) => (
          <div key={h} className="text-[10px] tracking-[0.18em]" style={{ color: 'var(--c-muted)' }}>
            {h}
          </div>
        ))}
        {cells.map((d, i) => (
          <div key={i} className="relative flex h-9 items-center justify-center">
            {d === p.d ? (
              <>
                <svg viewBox="0 0 24 24" className="absolute h-9 w-9" aria-hidden>
                  <path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z" fill="var(--c-primary)" />
                </svg>
                <span className="relative font-semibold" style={{ color: 'var(--c-text)' }}>
                  {d}
                </span>
              </>
            ) : (
              <span style={{ opacity: d ? 0.85 : 0 }}>{d ?? ''}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function EventCard({ ev, labels }: { ev: WeddingEvent; labels: SectionOf<'events'>['data']['labels'] }) {
  const { config } = useInv();
  const [mapOpen, setMapOpen] = useState(false);
  const p = parseIsoDate(ev.date);
  const weekday = ev.weekday.text?.trim() ? ev.weekday : { ...ev.weekday, text: weekdayVi(ev.date) };
  const query = [ev.venueName.text, ev.hall.text, ev.address.text].filter(Boolean).join(', ');
  const mapHref = ev.mapUrl || (query ? mapsSearchUrl(query) : '');
  const dirHref = ev.mapUrl && /maps\.app\.goo\.gl|goo\.gl\/maps/.test(ev.mapUrl) ? ev.mapUrl : query ? mapsDirectionsUrl(query) : '';
  const start = zonedToDate(`${ev.date}T${ev.partyTime || ev.welcomeTime || '00:00'}`, config.couple.timezone);
  const cal = start
    ? {
        title: `${ev.name.text} · ${config.couple.bride} & ${config.couple.groom}`,
        start,
        end: new Date(start.getTime() + (ev.durationHours || 3) * 3600000),
        location: query,
        description: `${ev.name.text} của ${config.couple.bride} & ${config.couple.groom}`,
      }
    : null;

  return (
    <div className="flex flex-col items-center text-center">
      <Txt f={ev.name} />
      {p && (
        <div className="my-5 flex items-center justify-center gap-5">
          <div className="w-20 border-y py-2 text-[12px] tracking-[0.2em] uppercase" style={{ borderColor: 'var(--c-line)' }}>
            <Txt f={weekday} />
          </div>
          <div className="font-serif text-6xl leading-none" style={{ fontFamily: `"${config.fonts.heading}", serif`, color: 'var(--c-accent)' }}>
            {String(p.d).padStart(2, '0')}
          </div>
          <div className="w-20 border-y py-2 text-[12px] tracking-[0.2em]" style={{ borderColor: 'var(--c-line)' }}>
            {String(p.m).padStart(2, '0')} · {p.y}
          </div>
        </div>
      )}
      <Txt f={ev.lunar} className="mb-4" />
      <div className="mb-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[14px]">
        {ev.welcomeTime && (
          <span className="flex items-center gap-2">
            <UiIcon name="clock" /> {labels.welcome}: <b className="font-semibold">{ev.welcomeTime}</b>
          </span>
        )}
        {ev.partyTime && (
          <span className="flex items-center gap-2">
            <UiIcon name="heart" /> {labels.party}: <b className="font-semibold">{ev.partyTime}</b>
          </span>
        )}
      </div>
      {ev.image?.url && <Img img={ev.image} className="mb-6 aspect-[16/10] w-full rounded-2xl" />}
      <Txt f={ev.venueName} as="h3" />
      <Txt f={ev.hall} className="mt-1" />
      <Txt f={ev.address} className="mt-2 max-w-[440px]" />
      <Txt f={ev.directions} className="mt-3 max-w-[440px] opacity-80" />
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        {mapHref && (
          ev.showMapEmbed && query ? (
            <Btn variant="outline" onClick={() => setMapOpen((v) => !v)}>
              <UiIcon name="map" /> {labels.map}
            </Btn>
          ) : (
            <Btn variant="outline" href={mapHref}>
              <UiIcon name="map" /> {labels.map}
            </Btn>
          )
        )}
        {dirHref && (
          <Btn variant="outline" href={dirHref}>
            <UiIcon name="route" /> {labels.directions}
          </Btn>
        )}
        {cal && <CalendarButton cal={cal} label={labels.save} />}
      </div>
      {mapOpen && query && (
        <iframe
          title="Bản đồ"
          src={mapsEmbedUrl(query)}
          className="mt-5 h-72 w-full rounded-2xl border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      )}
      {!mapHref && <p className="mt-4 text-xs opacity-60">(Địa chỉ đang được cập nhật)</p>}
      <span className="sr-only">{formatDateVi(ev.date)}</span>
    </div>
  );
}

function CalendarButton({ cal, label }: { cal: Parameters<typeof downloadIcs>[0]; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Btn onClick={() => setOpen((v) => !v)}>
        <UiIcon name="calendar" /> {label}
      </Btn>
      {open && (
        <div
          className="absolute left-1/2 top-full z-20 mt-2 w-56 -translate-x-1/2 overflow-hidden rounded-2xl text-left text-sm shadow-xl"
          style={{ background: 'var(--c-bg)', border: '1px solid var(--c-line)' }}
        >
          <a className="block px-4 py-3 hover:bg-black/5" href={googleCalendarUrl(cal)} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
            Google Calendar
          </a>
          <button
            type="button"
            className="block w-full px-4 py-3 text-left hover:bg-black/5"
            onClick={() => {
              downloadIcs(cal);
              setOpen(false);
            }}
          >
            Apple / Outlook (.ics)
          </button>
        </div>
      )}
    </div>
  );
}

export function EventsSection({ section }: { section: SectionOf<'events'> }) {
  const d = section.data;
  return (
    <SectionShell section={section}>
      <div className="text-center">
        <Txt f={d.title} as="h2" />
        <Txt f={d.subtitle} className="mx-auto mt-3 max-w-[520px]" />
      </div>
      <div className="mt-10 space-y-14">
        {d.events.map((ev, i) => (
          <Reveal key={ev.id} animation="fadeUp" delay={i * 0.08}>
            {i > 0 && <FloralDivider className="mx-auto mb-12 w-2/3" />}
            <EventCard ev={ev} labels={d.labels} />
          </Reveal>
        ))}
      </div>
      {d.showCalendar && (
        <Reveal animation="fadeUp" className="mt-14">
          <MiniCalendar date={d.calendarDate || d.events[0]?.date} title={<Txt f={d.calendarTitle} className="text-center" />} />
        </Reveal>
      )}
    </SectionShell>
  );
}
