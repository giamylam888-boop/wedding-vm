import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { GiftAccount, SectionOf } from '../../config/types';
import { Btn, Img, SectionShell, Txt } from '../primitives';
import { UiIcon } from '../../components/art/Icons';
import { useInv } from '../context';

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

function AccountCard({ a }: { a: GiftAccount }) {
  const [copied, setCopied] = useState(false);
  const { mode } = useInv();
  const empty = !a.number && !a.qr?.url;
  return (
    <div className="flex flex-col items-center rounded-[22px] px-5 py-6 text-center" style={{ background: 'color-mix(in srgb, var(--c-bg) 85%, white)', border: '1px solid var(--c-line)' }}>
      {a.avatar?.url && <Img img={a.avatar} className="mb-3 h-16 w-16 rounded-full" />}
      <p className="text-[11px] tracking-[0.24em] uppercase opacity-80">{a.label}</p>
      {a.qr?.url ? (
        <img src={a.qr.url} alt={`Mã QR chuyển khoản – ${a.holder}`} className="my-4 aspect-square w-48 rounded-xl bg-white object-contain p-2" loading="lazy" />
      ) : (
        <div className="my-4 flex aspect-square w-48 items-center justify-center rounded-xl border border-dashed text-xs opacity-60" style={{ borderColor: 'var(--c-line)' }}>
          {mode === 'editor' ? 'Tải ảnh QR ở bảng thuộc tính' : 'QR đang cập nhật'}
        </div>
      )}
      {a.holder && <p className="text-[16px] font-semibold">{a.holder}</p>}
      {a.bank && <p className="mt-0.5 text-[14px] opacity-80">{a.bank}</p>}
      {a.number && (
        <div className="mt-3 flex items-center gap-2">
          <span className="font-mono text-[17px] tracking-wider tabular-nums">{a.number}</span>
          <button
            type="button"
            className="inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-[12px]"
            style={{ background: 'var(--c-accent)', color: 'var(--c-accent-text)' }}
            onClick={async () => {
              const ok = await copyText(a.number.replace(/\s/g, ''));
              setCopied(ok);
              if (ok) setTimeout(() => setCopied(false), 1800);
            }}
            aria-label="Sao chép số tài khoản"
          >
            <UiIcon name={copied ? 'check' : 'copy'} className="h-3.5 w-3.5" />
            {copied ? 'Đã chép' : 'Sao chép'}
          </button>
        </div>
      )}
      {empty && mode === 'editor' && <p className="mt-2 text-xs opacity-60">Chưa nhập thông tin tài khoản.</p>}
    </div>
  );
}

export function GiftSection({ section }: { section: SectionOf<'gift'> }) {
  const d = section.data;
  const [open, setOpen] = useState(false);
  const accounts = d.accounts.filter((a) => a.enabled);
  const grid = (
    <div className={`grid gap-4 ${accounts.length > 1 ? '@xl:grid-cols-2' : 'mx-auto max-w-[340px]'}`}>
      {accounts.map((a) => (
        <AccountCard key={a.id} a={a} />
      ))}
    </div>
  );
  return (
    <SectionShell section={section}>
      <div className="text-center">
        <UiIcon name="gift" className="mx-auto mb-3 h-7 w-7 opacity-70" />
        <Txt f={d.title} as="h2" />
        <Txt f={d.message} className="mx-auto mt-4 max-w-[520px]" />
      </div>
      {accounts.length > 0 &&
        (d.displayMode === 'inline' ? (
          <div className="mt-8">{grid}</div>
        ) : (
          <div className="mt-8 flex justify-center">
            <Btn onClick={() => setOpen(true)}>
              <UiIcon name="gift" /> {d.buttonText}
            </Btn>
          </div>
        ))}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="fixed inset-0 z-[90] flex items-end justify-center bg-black/35 p-3 @container sm:items-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
                role="dialog"
                aria-modal="true"
                aria-label={d.title.text}
              >
                <motion.div
                  className="relative max-h-[88vh] w-full max-w-[680px] overflow-y-auto rounded-[26px] p-5 pt-12"
                  style={{ background: 'var(--c-bg)', color: 'var(--c-text)', paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 40, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button className="absolute right-3 top-3 rounded-full p-2.5 hover:bg-black/5" onClick={() => setOpen(false)} aria-label="Đóng">
                    <UiIcon name="close" className="h-5 w-5" />
                  </button>
                  {grid}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.getElementById('inv-root') || document.body,
        )}
    </SectionShell>
  );
}
