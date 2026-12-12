import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import type { GuestInvite, WeddingConfig } from '../config/types';
import { defaultConfig } from '../config/defaults';
import { fetchInvitation, fetchPublishedConfig } from '../lib/api';
import { isBackendConfigured } from '../lib/supabase';
import { Invitation } from '../invitation/Invitation';
import { Cluster } from '../components/art/Flowers';

type State =
  | { kind: 'loading' }
  | { kind: 'demo'; config: WeddingConfig }
  | { kind: 'unpublished' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; config: WeddingConfig; guest: GuestInvite | null };

function setMeta(name: string, content: string) {
  let m = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!m) {
    m = document.createElement('meta');
    m.name = name;
    document.head.appendChild(m);
  }
  m.content = content;
}

export function PublicPage() {
  const { token } = useParams();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (token) setMeta('robots', 'noindex, nofollow');
  }, [token]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!isBackendConfigured) {
        setState({ kind: 'demo', config: defaultConfig() });
        return;
      }
      try {
        const [config, guest] = await Promise.all([
          fetchPublishedConfig(),
          token ? fetchInvitation(token).catch(() => null) : Promise.resolve(null),
        ]);
        if (!alive) return;
        if (!config) return setState({ kind: 'unpublished' });
        setState({ kind: 'ready', config, guest });
      } catch (e) {
        if (alive) setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => {
      alive = false;
    };
  }, [token]);

  useEffect(() => {
    if (state.kind !== 'ready') return;
    const seo = state.config.seo;
    if (seo.title) document.title = seo.title;
    if (seo.description) setMeta('description', seo.description);
    if (seo.favicon) {
      let l = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!l) {
        l = document.createElement('link');
        l.rel = 'icon';
        document.head.appendChild(l);
      }
      l.href = seo.favicon;
    }
  }, [state]);

  if (state.kind === 'loading') {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#FFFCF8]">
        <div className="flex flex-col items-center gap-3 text-[#8a7f7a]">
          <Cluster className="h-14 w-20 animate-pulse" />
          <span className="text-xs tracking-[0.3em] uppercase">Đang mở thiệp</span>
        </div>
      </div>
    );
  }

  if (state.kind === 'unpublished' || state.kind === 'error') {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-[#FFFCF8] px-8 text-center text-[#514944]">
        <Cluster className="h-16 w-24" />
        <h1 className="font-serif text-3xl">Thiệp đang được chuẩn bị</h1>
        <p className="max-w-sm text-sm opacity-75">
          {state.kind === 'error'
            ? 'Không kết nối được máy chủ. Bạn vui lòng thử tải lại trang sau ít phút.'
            : 'Cô dâu chú rể đang hoàn thiện thiệp cưới. Bạn quay lại sau nhé!'}
        </p>
        {state.kind === 'error' && (
          <button className="ed-btn" onClick={() => window.location.reload()}>
            Tải lại
          </button>
        )}
      </div>
    );
  }

  if (state.kind === 'demo') {
    return (
      <>
        <div className="fixed inset-x-0 top-0 z-[80] bg-[#4a3f3b] px-4 py-2 text-center text-[12px] text-white" style={{ paddingTop: 'max(8px, env(safe-area-inset-top))' }}>
          Chế độ xem mẫu – website <b>chưa kết nối Supabase</b>. Xem README để cấu hình biến môi trường.
        </div>
        <Invitation
          config={state.config}
          mode="public"
          canSubmit={false}
          submitBlockedReason="Chưa kết nối máy chủ (Supabase) nên chưa thể gửi. Đây là bản xem mẫu."
        />
      </>
    );
  }

  return <Invitation config={state.config} guest={state.guest} mode="public" canSubmit />;
}
