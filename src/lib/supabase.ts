import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anon = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const WEDDING_SLUG = ((import.meta.env.VITE_WEDDING_SLUG as string | undefined) || 'main').trim().toLowerCase();
export const PUBLIC_SITE_URL = ((import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined) || '').trim().replace(/\/$/, '');

export const isBackendConfigured = Boolean(url && anon && /^https?:\/\//.test(url));

export const supabase: SupabaseClient | null = isBackendConfigured
  ? createClient(url!, anon!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error('BACKEND_NOT_CONFIGURED');
  return supabase;
}

export function siteOrigin() {
  return PUBLIC_SITE_URL || window.location.origin;
}

/** Khóa thiết bị ẩn danh (giúp server chống gửi trùng). Không chứa dữ liệu cá nhân. */
export function clientKey(): string {
  const k = 'wi_ck';
  try {
    let v = localStorage.getItem(k);
    if (!v) {
      v = crypto.getRandomValues(new Uint32Array(4)).join('-');
      localStorage.setItem(k, v);
    }
    return v;
  } catch {
    return '';
  }
}
