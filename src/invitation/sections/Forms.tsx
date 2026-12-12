// Lời chúc (Guestbook) + RSVP – kết nối Supabase thật, không giả lập thành công.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import type { RsvpData, SectionOf, WishesData } from '../../config/types';
import { Btn, SectionShell, Txt } from '../primitives';
import { useInv } from '../context';
import { fetchPublicWishes, PUBLIC_ERROR_TEXT, submitRsvp, submitWish, type PublicWish } from '../../lib/api';
import { Cluster } from '../../components/art/Flowers';

const inputCls =
  'w-full rounded-[14px] border bg-white/70 px-4 py-3 text-[15px] outline-none transition placeholder:opacity-50 focus:bg-white focus:ring-2';
const inputStyle = { borderColor: 'var(--c-line)', color: 'var(--c-text)', '--tw-ring-color': 'color-mix(in srgb, var(--c-primary) 70%, transparent)' } as CSSProperties;

function NotConnected() {
  const { submitBlockedReason } = useInv();
  return (
    <p className="mt-3 rounded-xl px-4 py-3 text-center text-[13px]" style={{ background: 'var(--c-soft)' }} role="status">
      {submitBlockedReason || 'Chức năng gửi đang tạm đóng.'}
    </p>
  );
}

/** Honeypot + thời gian tối thiểu để chặn bot đơn giản */
function useAntiBot() {
  const mounted = useRef(Date.now());
  const [hp, setHp] = useState('');
  const isBot = () => hp.trim() !== '' || Date.now() - mounted.current < 2500;
  const field = (
    <input
      type="text"
      name="website"
      tabIndex={-1}
      autoComplete="off"
      value={hp}
      onChange={(e) => setHp(e.target.value)}
      className="absolute -left-[9999px] h-0 w-0 opacity-0"
      aria-hidden
    />
  );
  return { isBot, field };
}

// ======================= WISHES =======================
export function WishesBlock({ d }: { d: WishesData }) {
  const { canSubmit, guest, mode, config } = useInv();
  const [list, setList] = useState<PublicWish[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(guest?.displayName || '');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [more, setMore] = useState(true);
  const { isBot, field } = useAntiBot();

  useEffect(() => {
    if (!canSubmit || mode !== 'public') return;
    setLoading(true);
    fetchPublicWishes(30)
      .then((r) => {
        setList(r);
        setMore(r.length === 30);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [canSubmit, mode]);

  const loadMore = async () => {
    const r = await fetchPublicWishes(30, list.length).catch(() => []);
    setList((l) => [...l, ...r]);
    setMore(r.length === 30);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!canSubmit) return;
    if (!name.trim()) return setErr(PUBLIC_ERROR_TEXT.name_required);
    if (msg.trim().length < 2) return setErr(PUBLIC_ERROR_TEXT.message_required);
    if (isBot()) return setErr('Vui lòng thử lại sau giây lát.');
    setBusy(true);
    try {
      const r = await submitWish(name.trim(), msg.trim(), guest?.token);
      if (!r.ok) {
        setErr(PUBLIC_ERROR_TEXT[r.error || ''] || 'Không gửi được, vui lòng thử lại.');
      } else {
        setDone(r.pending ? `${d.thankYou} ${d.pendingNote}` : d.thankYou);
        if (!r.pending && !r.duplicate) setList((l) => [{ name: name.trim(), message: msg.trim(), created_at: new Date().toISOString() }, ...l]);
        setMsg('');
      }
    } catch {
      setErr('Không kết nối được máy chủ. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const sample: PublicWish[] =
    mode === 'editor'
      ? [
          { name: 'Lời chúc mẫu', message: 'Lời chúc thật của khách mời sẽ hiển thị ở đây sau khi bạn duyệt.', created_at: '' },
        ]
      : [];
  const shown = list.length ? list : sample;

  return (
    <>
      <form onSubmit={onSubmit} className="relative mx-auto mt-8 max-w-[520px] space-y-3 text-left" noValidate>
        {field}
        <label className="sr-only" htmlFor="wish-name">
          Tên
        </label>
        <input id="wish-name" className={inputCls} style={inputStyle} placeholder={d.namePlaceholder} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        <label className="sr-only" htmlFor="wish-msg">
          Lời chúc
        </label>
        <textarea
          id="wish-msg"
          className={`${inputCls} min-h-[120px] resize-y`}
          style={inputStyle}
          placeholder={d.messagePlaceholder}
          value={msg}
          maxLength={1000}
          onChange={(e) => setMsg(e.target.value)}
        />
        {err && (
          <p className="text-[13px] text-[#B5525E]" role="alert">
            {err}
          </p>
        )}
        <AnimatePresence>
          {done && (
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl px-4 py-3 text-center text-[14px]"
              style={{ background: 'var(--c-soft)' }}
              role="status"
            >
              {done}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="flex justify-center pt-1">
          <Btn type="submit" disabled={busy || !canSubmit}>
            {busy ? 'Đang gửi…' : d.buttonText}
          </Btn>
        </div>
        {!canSubmit && <NotConnected />}
      </form>

      <div className={`mx-auto mt-12 ${d.display === 'cards' ? 'grid gap-4 @2xl:grid-cols-2' : 'max-w-[560px] space-y-8'}`}>
        {loading && <p className="text-center text-sm opacity-60">Đang tải lời chúc…</p>}
        {shown.map((w, i) =>
          d.display === 'cards' ? (
            <motion.article
              key={`${w.created_at}-${i}`}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="relative rounded-[6px] px-5 pb-5 pt-6 text-left shadow-[0_14px_30px_-22px_rgba(70,50,40,.5)]"
              style={{ background: '#fffdf9', transform: `rotate(${((i * 13) % 5) - 2}deg)`, color: '#5a4f49' }}
            >
              <Cluster className="absolute -right-2 -top-3 h-8 w-11 opacity-80" />
              <p className="whitespace-pre-line text-[15px] leading-relaxed" style={{ fontFamily: `"${config.fonts.heading}", serif`, fontStyle: 'italic' }}>
                {w.message}
              </p>
              <p className="mt-3 text-right text-[12px] tracking-[0.14em] uppercase opacity-70">— {w.name}</p>
            </motion.article>
          ) : (
            <article key={`${w.created_at}-${i}`} className="text-center">
              <p className="whitespace-pre-line text-[17px] italic leading-relaxed" style={{ fontFamily: `"${config.fonts.heading}", serif` }}>
                “{w.message}”
              </p>
              <p className="mt-2 text-[11px] tracking-[0.2em] uppercase opacity-70">{w.name}</p>
            </article>
          ),
        )}
      </div>
      {mode === 'public' && more && list.length > 0 && (
        <div className="mt-6 flex justify-center">
          <Btn variant="ghost" onClick={loadMore}>
            Xem thêm lời chúc
          </Btn>
        </div>
      )}
    </>
  );
}

export function WishesSection({ section }: { section: SectionOf<'wishes'> }) {
  const d = section.data;
  return (
    <SectionShell section={section}>
      <div className="text-center">
        <Txt f={d.title} as="h2" />
        <Txt f={d.subtitle} className="mx-auto mt-3 max-w-[520px]" />
      </div>
      <WishesBlock d={d} />
    </SectionShell>
  );
}

// ======================= RSVP =======================
const clampInt = (v: string, min: number, max: number) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min;
};

export function RsvpForm({ d }: { d: RsvpData }) {
  const { canSubmit, guest, config } = useInv();
  const prev = guest?.rsvp;
  const [name, setName] = useState(prev?.name || guest?.displayName || '');
  const [phone, setPhone] = useState(prev?.phone || '');
  const [attending, setAttending] = useState<boolean | null>(prev ? prev.attending : null);
  const [companions, setCompanions] = useState(prev?.companions ?? Math.max(0, (guest?.invitedCount || 1) - 1));
  const [children, setChildren] = useState(prev?.children ?? 0);
  const [veg, setVeg] = useState(prev?.vegetarian ?? 0);
  const [note, setNote] = useState(prev?.note || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const { isBot, field } = useAntiBot();

  const deadline = config.rsvp.deadline ? new Date(config.rsvp.deadline) : null;
  const closed = !!deadline && Date.now() > deadline.getTime();

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (!canSubmit || closed) return;
    if (!name.trim()) return setErr(PUBLIC_ERROR_TEXT.name_required);
    if (attending === null) return setErr(PUBLIC_ERROR_TEXT.attending_required);
    if (isBot()) return setErr('Vui lòng thử lại sau giây lát.');
    setBusy(true);
    try {
      const r = await submitRsvp({
        token: guest?.token,
        name: name.trim(),
        phone: phone.trim(),
        attending,
        companions: attending ? companions : 0,
        children: attending ? children : 0,
        vegetarian: attending ? veg : 0,
        note: note.trim(),
      });
      if (!r.ok) setErr(PUBLIC_ERROR_TEXT[r.error || ''] || 'Không gửi được, vui lòng thử lại.');
      else setDone(attending ? d.successYes : d.successNo);
    } catch {
      setErr('Không kết nối được máy chủ. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  if (closed) {
    return (
      <p className="mx-auto mt-8 max-w-[460px] rounded-2xl px-5 py-4 text-center text-[15px]" style={{ background: 'var(--c-soft)' }}>
        {d.closedMessage}
      </p>
    );
  }

  if (done) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mx-auto mt-8 flex max-w-[460px] flex-col items-center rounded-[22px] px-6 py-8 text-center"
        style={{ background: 'var(--c-soft)' }}
        role="status"
      >
        <Cluster className="mb-3 h-12 w-16" />
        <p className="text-[16px] leading-relaxed">{done}</p>
        <button type="button" className="mt-4 text-[13px] underline underline-offset-4 opacity-75" onClick={() => setDone(null)}>
          Sửa lại phản hồi
        </button>
      </motion.div>
    );
  }

  const numberField = (label: string, value: number, set: (n: number) => void, max: number, id: string) => (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] opacity-80">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button type="button" className="h-11 w-11 shrink-0 rounded-full border text-lg" style={{ borderColor: 'var(--c-line)' }} onClick={() => set(Math.max(0, value - 1))} aria-label={`Giảm ${label}`}>
          −
        </button>
        <input
          id={id}
          inputMode="numeric"
          className={`${inputCls} text-center`}
          style={inputStyle}
          value={value}
          onChange={(e) => set(clampInt(e.target.value, 0, max))}
        />
        <button type="button" className="h-11 w-11 shrink-0 rounded-full border text-lg" style={{ borderColor: 'var(--c-line)' }} onClick={() => set(Math.min(max, value + 1))} aria-label={`Tăng ${label}`}>
          +
        </button>
      </div>
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="relative mx-auto mt-8 max-w-[480px] space-y-4 text-left" noValidate>
      {field}
      {prev && <p className="rounded-xl px-4 py-2.5 text-center text-[13px]" style={{ background: 'var(--c-soft)' }}>Bạn đã phản hồi trước đó – có thể cập nhật lại bên dưới.</p>}
      <div>
        <label htmlFor="rsvp-name" className="mb-1.5 block text-[13px] opacity-80">
          Họ và tên khách mời *
        </label>
        <input id="rsvp-name" className={inputCls} style={inputStyle} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </div>
      {d.askPhone && (
        <div>
          <label htmlFor="rsvp-phone" className="mb-1.5 block text-[13px] opacity-80">
            Số điện thoại (tùy chọn)
          </label>
          <input id="rsvp-phone" className={inputCls} style={inputStyle} value={phone} maxLength={20} inputMode="tel" onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
        </div>
      )}
      <fieldset>
        <legend className="mb-2 block text-[13px] opacity-80">Bạn có thể tham dự không? *</legend>
        <div className="grid gap-2.5 @md:grid-cols-2">
          {[
            [true, d.yesLabel],
            [false, d.noLabel],
          ].map(([v, label]) => {
            const active = attending === v;
            return (
              <button
                key={String(v)}
                type="button"
                aria-pressed={active}
                onClick={() => setAttending(v as boolean)}
                className="min-h-12 rounded-[14px] border px-4 py-3 text-[14px] transition"
                style={{
                  borderColor: active ? 'var(--c-accent)' : 'var(--c-line)',
                  background: active ? 'color-mix(in srgb, var(--c-primary) 45%, white)' : 'rgba(255,255,255,.6)',
                  fontWeight: active ? 600 : 400,
                }}
              >
                {label as string}
              </button>
            );
          })}
        </div>
      </fieldset>
      <AnimatePresence initial={false}>
        {attending === true && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-4 overflow-hidden">
            {numberField('Số người đi cùng', companions, setCompanions, Math.min(20, d.maxCompanions), 'rsvp-comp')}
            {d.askChildren && numberField('Số lượng trẻ em (tùy chọn)', children, setChildren, 20, 'rsvp-child')}
            {d.askVegetarian && numberField('Số suất ăn chay (tùy chọn)', veg, (n) => setVeg(Math.min(n, companions + 1)), companions + 1, 'rsvp-veg')}
          </motion.div>
        )}
      </AnimatePresence>
      <div>
        <label htmlFor="rsvp-note" className="mb-1.5 block text-[13px] opacity-80">
          Ghi chú dành cho cô dâu chú rể
        </label>
        <textarea id="rsvp-note" className={`${inputCls} min-h-[96px]`} style={inputStyle} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
      </div>
      {err && (
        <p className="text-[13px] text-[#B5525E]" role="alert">
          {err}
        </p>
      )}
      {deadline && (
        <p className="text-center text-[12px] opacity-70">
          Vui lòng xác nhận trước {deadline.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
        </p>
      )}
      <div className="flex justify-center pt-1">
        <Btn type="submit" disabled={busy || !canSubmit}>
          {busy ? 'Đang gửi…' : d.buttonText}
        </Btn>
      </div>
      {!canSubmit && <NotConnected />}
    </form>
  );
}

export function RsvpSection({ section }: { section: SectionOf<'rsvp'> }) {
  const d = section.data;
  return (
    <SectionShell section={section}>
      <div className="text-center">
        <Txt f={d.title} as="h2" />
        <Txt f={d.subtitle} className="mx-auto mt-3 max-w-[480px]" />
      </div>
      <RsvpForm d={d} />
    </SectionShell>
  );
}
