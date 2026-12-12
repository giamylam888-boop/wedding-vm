import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router';
import type { Session } from '@supabase/supabase-js';
import { isBackendConfigured, supabase, WEDDING_SLUG } from '../lib/supabase';
import { claimWedding, publish, saveDraft, unpublish, type WeddingRow } from '../lib/api';
import { defaultConfig, normalizeConfig } from '../config/defaults';
import type { WeddingConfig } from '../config/types';
import { deepClone, stableStringify } from '../lib/id';
import type { MediaAsset } from '../lib/media';
import type { Selection } from '../invitation/context';
import { EditorCtx, historyReducer, useEditor, type EditorCtxValue, type PickOptions, type SaveStatus } from './EditorContext';
import { EditorPage } from './EditorPage';
import { MediaLibrary } from './MediaLibrary';
import { GuestsPage } from './pages/GuestsPage';
import { RsvpPage } from './pages/RsvpPage';
import { WishesPage } from './pages/WishesPage';
import { SettingsPage } from './pages/SettingsPage';
import { Cluster } from '../components/art/Flowers';

// ---------------- Chưa cấu hình ----------------
function NotConfigured() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-[#faf7f5] p-6">
      <div className="max-w-lg rounded-3xl bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-xl font-semibold text-stone-800">Chưa kết nối Supabase</h1>
        <p className="mb-4 text-sm leading-relaxed text-stone-600">
          Trang quản trị cần cơ sở dữ liệu để đăng nhập, lưu thiết kế, khách mời, RSVP và lời chúc. Hệ thống <b>không giả lập</b> các chức năng này khi chưa có backend.
        </p>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-stone-600">
          <li>Tạo project tại supabase.com và chạy file <code>supabase/migrations/*.sql</code>.</li>
          <li>
            Đặt biến môi trường <code>VITE_SUPABASE_URL</code> và <code>VITE_SUPABASE_ANON_KEY</code> (file <code>.env</code> hoặc Netlify → Site settings → Environment variables).
          </li>
          <li>Build/deploy lại website.</li>
        </ol>
        <p className="mt-4 text-xs text-stone-400">Chi tiết: README.md → “Kết nối Supabase”.</p>
      </div>
    </div>
  );
}

// ---------------- Đăng nhập ----------------
function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setMsg({ t: error.message === 'Invalid login credentials' ? 'Email hoặc mật khẩu không đúng.' : error.message });
  };
  const forgot = async () => {
    if (!email.trim()) return setMsg({ t: 'Nhập email trước khi bấm “Quên mật khẩu”.' });
    const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin` });
    setMsg(error ? { t: error.message } : { t: 'Đã gửi email đặt lại mật khẩu (nếu email tồn tại).', ok: true });
  };
  return (
    <div className="flex min-h-svh items-center justify-center bg-[#faf7f5] p-5">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-[0_20px_60px_-30px_rgba(60,40,30,.35)]">
        <Cluster className="mx-auto mb-2 h-12 w-16" />
        <h1 className="mb-1 text-center font-serif text-2xl text-stone-800">Wedding Editor</h1>
        <p className="mb-6 text-center text-[12px] text-stone-400">Đăng nhập dành cho cô dâu & chú rể</p>
        <label className="ed-label">Email</label>
        <input className="ed-input mb-3 !py-2.5" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label className="ed-label">Mật khẩu</label>
        <input className="ed-input mb-4 !py-2.5" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {msg && <p className={`mb-3 text-[13px] ${msg.ok ? 'text-emerald-600' : 'text-rose-500'}`}>{msg.t}</p>}
        <button className="ed-btn ed-btn-primary w-full !py-2.5" disabled={busy}>
          {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
        <button type="button" className="mt-3 w-full text-center text-[12px] text-stone-500 underline" onClick={forgot}>
          Quên mật khẩu
        </button>
      </form>
    </div>
  );
}

function SetNewPassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <div className="flex min-h-svh items-center justify-center bg-[#faf7f5] p-5">
      <form
        className="w-full max-w-sm rounded-3xl bg-white p-7"
        onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await supabase!.auth.updateUser({ password: pw });
          if (error) setMsg(error.message);
          else onDone();
        }}
      >
        <h1 className="mb-4 text-lg font-semibold">Đặt mật khẩu mới</h1>
        <input className="ed-input mb-3" type="password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Tối thiểu 8 ký tự" required />
        {msg && <p className="mb-2 text-[13px] text-rose-500">{msg}</p>}
        <button className="ed-btn ed-btn-primary w-full">Lưu mật khẩu</button>
      </form>
    </div>
  );
}

// ---------------- Provider ----------------
function EditorProvider({ initial, children }: { initial: WeddingRow; children: ReactNode }) {
  const [wedding, setWedding] = useState(initial);
  const [hist, dispatch] = useReducer(historyReducer, { present: initial.draft_config, past: [], future: [], lastGroup: null, lastAt: 0, version: 0 });
  const [selection, setSelection] = useState<Selection>({ sectionId: 'global' });
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [toasts, setToasts] = useState<{ id: number; msg: string; kind: 'ok' | 'error' }[]>([]);
  const [picker, setPicker] = useState<(PickOptions & { resolve: (a: MediaAsset[] | null) => void }) | null>(null);
  const savedVersion = useRef(0);
  const latest = useRef(hist);
  latest.current = hist;

  const toast = useCallback((msg: string, kind: 'ok' | 'error' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3000);
  }, []);

  const update = useCallback((mutate: (d: WeddingConfig) => void, group?: string) => {
    const next = deepClone(latest.current.present);
    mutate(next);
    dispatch({ type: 'set', config: next, group });
  }, []);
  const replaceConfig = useCallback((c: WeddingConfig, group?: string) => dispatch({ type: 'set', config: c, group }), []);

  const saveNow = useCallback(async () => {
    const v = latest.current.version;
    if (v === savedVersion.current) return;
    setSaveStatus('saving');
    try {
      await saveDraft(wedding.id, latest.current.present);
      savedVersion.current = v;
      setSaveStatus(latest.current.version === v ? 'saved' : 'dirty');
    } catch (e) {
      setSaveStatus('error');
      toast('Lưu bản nháp thất bại: ' + (e as Error).message, 'error');
      throw e;
    }
  }, [wedding.id, toast]);

  // Auto save (debounce)
  useEffect(() => {
    if (hist.version === savedVersion.current) return;
    setSaveStatus('dirty');
    const t = setTimeout(() => void saveNow().catch(() => undefined), 1400);
    return () => clearTimeout(t);
  }, [hist.version, saveNow]);

  // Cảnh báo khi rời trang chưa lưu
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (latest.current.version !== savedVersion.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, []);

  // Phím tắt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable;
      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveNow().then(() => toast('Đã lưu bản nháp'));
        return;
      }
      if (typing) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        dispatch({ type: 'undo' });
      } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
        e.preventDefault();
        dispatch({ type: 'redo' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveNow, toast]);

  const pickMedia = useCallback((opts: PickOptions) => new Promise<MediaAsset[] | null>((resolve) => setPicker({ ...opts, resolve })), []);

  const value: EditorCtxValue = useMemo(
    () => ({
      wedding,
      setWedding,
      config: hist.present,
      update,
      replaceConfig,
      undo: () => dispatch({ type: 'undo' }),
      redo: () => dispatch({ type: 'redo' }),
      canUndo: hist.past.length > 0,
      canRedo: hist.future.length > 0,
      selection,
      setSelection,
      pickMedia,
      saveStatus,
      saveNow,
      toast,
    }),
    [wedding, hist, update, replaceConfig, selection, pickMedia, saveStatus, saveNow, toast],
  );

  return (
    <EditorCtx.Provider value={value}>
      {children}
      {picker && (
        <div className="fixed inset-0 z-[400] flex items-end justify-center bg-black/30 sm:items-center sm:p-6" onClick={() => { picker.resolve(null); setPicker(null); }}>
          <div className="h-[86svh] w-full max-w-4xl overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <MediaLibrary
              picker={picker}
              onPick={(a) => {
                picker.resolve(a);
                setPicker(null);
              }}
              onClose={() => {
                picker.resolve(null);
                setPicker(null);
              }}
            />
          </div>
        </div>
      )}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[500] flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto max-w-[90vw] rounded-full px-4 py-2 text-[13px] shadow-lg ${t.kind === 'error' ? 'bg-rose-600 text-white' : 'bg-stone-900 text-white'}`} role="status">
            {t.msg}
          </div>
        ))}
      </div>
    </EditorCtx.Provider>
  );
}

// ---------------- Shell ----------------
const SAVE_LABEL: Record<SaveStatus, string> = { saved: 'Đã lưu nháp', saving: 'Đang lưu…', dirty: 'Có thay đổi…', error: 'Lỗi lưu!' };

function Shell({ email }: { email: string }) {
  const { wedding, setWedding, config, saveStatus, saveNow, toast } = useEditor();
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  const base = loc.pathname.startsWith('/editor') ? '/editor' : '/admin';

  const unpublishedChanges = useMemo(
    () => !wedding.is_published || !wedding.published_config || stableStringify(config) !== stableStringify(normalizeConfig(wedding.published_config)),
    [config, wedding.is_published, wedding.published_config],
  );

  const doPublish = async () => {
    if (!confirm('Xuất bản bản nháp hiện tại lên website công khai?')) return;
    setBusy(true);
    try {
      await saveNow();
      const at = await publish(wedding.id);
      setWedding({ ...wedding, published_config: deepClone(config), is_published: true, published_at: at });
      toast('Đã xuất bản! Khách mời sẽ thấy phiên bản mới.');
    } catch (e) {
      toast('Xuất bản thất bại: ' + (e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const doUnpublish = async () => {
    if (!confirm('Gỡ thiệp khỏi website công khai? Khách mời sẽ thấy “Thiệp đang được chuẩn bị”.')) return;
    try {
      await unpublish(wedding.id);
      setWedding({ ...wedding, is_published: false });
      toast('Đã gỡ xuất bản');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const tabs = [
    ['', 'Thiết kế'],
    ['guests', 'Khách mời'],
    ['rsvp', 'RSVP'],
    ['wishes', 'Lời chúc'],
    ['settings', 'Cài đặt'],
  ];

  return (
    <div className="flex h-svh flex-col bg-[#faf7f5] text-stone-700" style={{ fontFamily: '"Be Vietnam Pro", system-ui, sans-serif' }}>
      <header className="flex shrink-0 items-center gap-2 border-b border-stone-200 bg-white px-3 py-2" style={{ paddingTop: 'max(8px, env(safe-area-inset-top))' }}>
        <span className="hidden font-serif text-lg text-stone-800 md:inline">♡ Editor</span>
        <nav className="ed-scroll flex flex-1 gap-0.5 overflow-x-auto md:ml-4">
          {tabs.map(([p, label]) => (
            <NavLink
              key={p}
              to={p ? `${base}/${p}` : base}
              end={!p}
              className={({ isActive }) => `shrink-0 rounded-lg px-3 py-1.5 text-[13px] ${isActive ? 'bg-stone-800 text-white' : 'text-stone-600 hover:bg-stone-100'}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <span className={`hidden text-[11px] sm:inline ${saveStatus === 'error' ? 'text-rose-500' : 'text-stone-400'}`}>{SAVE_LABEL[saveStatus]}</span>
        <button className="ed-btn hidden sm:inline-flex" onClick={() => void saveNow().then(() => toast('Đã lưu bản nháp'))}>
          Lưu nháp
        </button>
        <a className="ed-btn hidden md:inline-flex" href="/" target="_blank" rel="noopener">
          Trang công khai ↗
        </a>
        <button className="ed-btn ed-btn-primary" onClick={doPublish} disabled={busy}>
          {busy ? 'Đang xuất bản…' : unpublishedChanges ? 'Xuất bản' : 'Đã xuất bản ✓'}
        </button>
        <div className="relative">
          <button className="ed-btn !px-2" onClick={() => setMenu((v) => !v)} aria-label="Menu">
            ⋯
          </button>
          {menu && (
            <div className="absolute right-0 top-full z-50 mt-1 w-60 rounded-xl border border-stone-200 bg-white py-1 text-[13px] shadow-xl" onMouseLeave={() => setMenu(false)}>
              <p className="px-3 py-2 text-[11px] text-stone-400">
                {email}
                <br />
                Thiệp: <b>{WEDDING_SLUG}</b> · {wedding.is_published ? `Đang công khai${wedding.published_at ? ' từ ' + new Date(wedding.published_at).toLocaleString('vi-VN') : ''}` : 'Chưa công khai'}
              </p>
              {wedding.is_published && (
                <button className="block w-full px-3 py-2 text-left text-rose-500 hover:bg-stone-50" onClick={doUnpublish}>
                  Gỡ xuất bản (Unpublish)
                </button>
              )}
              <button className="block w-full px-3 py-2 text-left hover:bg-stone-50" onClick={() => supabase!.auth.signOut()}>
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </header>
      <div className="min-h-0 flex-1">
        <Routes>
          <Route index element={<EditorPage />} />
          <Route path="guests" element={<PageWrap><GuestsPage /></PageWrap>} />
          <Route path="rsvp" element={<PageWrap><RsvpPage /></PageWrap>} />
          <Route path="wishes" element={<PageWrap><WishesPage /></PageWrap>} />
          <Route path="settings" element={<PageWrap><SettingsPage /></PageWrap>} />
        </Routes>
      </div>
    </div>
  );
}

function PageWrap({ children }: { children: ReactNode }) {
  return <div className="ed-scroll h-full overflow-y-auto">{children}</div>;
}

// ---------------- App ----------------
export default function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);
  const [wedding, setWedding] = useState<WeddingRow | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const prev = document.querySelector('meta[name="robots"]');
    const m = prev || document.createElement('meta');
    m.setAttribute('name', 'robots');
    m.setAttribute('content', 'noindex, nofollow');
    if (!prev) document.head.appendChild(m);
    document.title = 'Wedding Editor';
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((ev, s) => {
      if (ev === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id;
  useEffect(() => {
    if (!userId) {
      setWedding(null);
      return;
    }
    setErr(null);
    claimWedding(defaultConfig())
      .then(setWedding)
      .catch((e) => setErr(String(e.message || e).includes('slug_owned') ? 'Tài khoản này không phải chủ của thiệp cưới này. Vui lòng đăng nhập bằng tài khoản quản trị đúng.' : e.message));
  }, [userId]);

  if (!isBackendConfigured) return <NotConfigured />;
  if (session === undefined) return <div className="flex min-h-svh items-center justify-center text-sm text-stone-400">Đang kiểm tra đăng nhập…</div>;
  if (recovery && session) return <SetNewPassword onDone={() => setRecovery(false)} />;
  if (!session) return <Login />;
  if (err)
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="max-w-md text-sm text-rose-600">{err}</p>
        <button className="ed-btn" onClick={() => supabase!.auth.signOut()}>
          Đăng xuất
        </button>
      </div>
    );
  if (!wedding) return <div className="flex min-h-svh items-center justify-center text-sm text-stone-400">Đang tải thiệp…</div>;

  return (
    <EditorProvider initial={wedding}>
      <Shell email={session.user.email || ''} />
    </EditorProvider>
  );
}
