import { clientKey, requireSupabase, supabase, WEDDING_SLUG } from './supabase';
import type { GuestInvite, Section, Theme, WeddingConfig } from '../config/types';
import { normalizeConfig } from '../config/defaults';

// ======================= PUBLIC =======================

export async function fetchPublishedConfig(): Promise<WeddingConfig | null> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('get_published_wedding', { p_slug: WEDDING_SLUG });
  if (error) throw error;
  if (!data || !data.config) return null;
  return normalizeConfig(data.config);
}

export async function fetchInvitation(token: string): Promise<GuestInvite | null> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('get_invitation', { p_slug: WEDDING_SLUG, p_token: token });
  if (error) throw error;
  return (data as GuestInvite) || null;
}

export interface RsvpInput {
  token?: string;
  name: string;
  phone: string;
  attending: boolean;
  companions: number;
  children: number;
  vegetarian: number;
  note: string;
}

export async function submitRsvp(input: RsvpInput): Promise<{ ok: boolean; error?: string; updated?: boolean }> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('submit_rsvp', {
    p_slug: WEDDING_SLUG,
    p_token: input.token || null,
    p_name: input.name,
    p_phone: input.phone,
    p_attending: input.attending,
    p_companions: input.companions,
    p_children: input.children,
    p_vegetarian: input.vegetarian,
    p_note: input.note,
    p_client_key: clientKey(),
  });
  if (error) throw error;
  return data;
}

export async function submitWish(name: string, message: string, token?: string) {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('submit_wish', {
    p_slug: WEDDING_SLUG,
    p_token: token || null,
    p_name: name,
    p_message: message,
    p_client_key: clientKey(),
  });
  if (error) throw error;
  return data as { ok: boolean; error?: string; pending?: boolean; duplicate?: boolean };
}

export interface PublicWish {
  name: string;
  message: string;
  created_at: string;
}
export async function fetchPublicWishes(limit = 60, offset = 0): Promise<PublicWish[]> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('get_public_wishes', { p_slug: WEDDING_SLUG, p_limit: limit, p_offset: offset });
  if (error) throw error;
  return (data || []) as PublicWish[];
}

export const PUBLIC_ERROR_TEXT: Record<string, string> = {
  not_found: 'Thiệp chưa được xuất bản.',
  name_required: 'Bạn vui lòng nhập tên.',
  message_required: 'Bạn vui lòng nhập lời chúc.',
  attending_required: 'Bạn vui lòng chọn có tham dự hay không.',
  closed: 'Đã hết thời hạn xác nhận tham dự.',
  rate_limited: 'Bạn gửi hơi nhanh, vui lòng thử lại sau ít phút.',
  links_not_allowed: 'Lời chúc không được chứa đường link.',
};

// ======================= ADMIN =======================

export interface WeddingRow {
  id: string;
  owner_id: string;
  slug: string;
  draft_config: WeddingConfig;
  published_config: WeddingConfig | null;
  is_published: boolean;
  published_at: string | null;
  updated_at: string;
}

export async function claimWedding(defaultCfg: WeddingConfig): Promise<WeddingRow> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('claim_wedding', { p_slug: WEDDING_SLUG, p_config: defaultCfg });
  if (error) throw error;
  const row = data as WeddingRow;
  return { ...row, draft_config: normalizeConfig(row.draft_config) };
}

export async function saveDraft(weddingId: string, config: WeddingConfig) {
  const sb = requireSupabase();
  const { error } = await sb.from('weddings').update({ draft_config: config }).eq('id', weddingId);
  if (error) throw error;
}

export async function publish(weddingId: string, label = '') {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('publish_wedding', { p_wedding_id: weddingId, p_label: label });
  if (error) throw error;
  return data as string;
}

export async function unpublish(weddingId: string) {
  const sb = requireSupabase();
  const { error } = await sb.rpc('unpublish_wedding', { p_wedding_id: weddingId });
  if (error) throw error;
}

export interface VersionRow {
  id: string;
  kind: 'publish' | 'snapshot';
  label: string;
  created_at: string;
  config?: WeddingConfig;
}
export async function listVersions(weddingId: string): Promise<VersionRow[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('published_versions')
    .select('id, kind, label, created_at')
    .eq('wedding_id', weddingId)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw error;
  return data as VersionRow[];
}
export async function getVersionConfig(id: string): Promise<WeddingConfig> {
  const sb = requireSupabase();
  const { data, error } = await sb.from('published_versions').select('config').eq('id', id).single();
  if (error) throw error;
  return normalizeConfig(data.config);
}
export async function saveSnapshot(weddingId: string, config: WeddingConfig, label: string) {
  const sb = requireSupabase();
  const { error } = await sb.from('published_versions').insert({ wedding_id: weddingId, kind: 'snapshot', label, config });
  if (error) throw error;
}
export async function deleteVersion(id: string) {
  const sb = requireSupabase();
  const { error } = await sb.from('published_versions').delete().eq('id', id);
  if (error) throw error;
}

// ---- Themes ----
export interface ThemeRow {
  id: string;
  name: string;
  primary_color: string;
  secondary_color: string;
  background_color: string;
  text_color: string;
  extra: Partial<Theme>;
}
export async function listThemes(weddingId: string): Promise<Theme[]> {
  const sb = requireSupabase();
  const { data, error } = await sb.from('themes').select('*').eq('wedding_id', weddingId).order('created_at');
  if (error) throw error;
  return (data as ThemeRow[]).map((r) => ({
    ...r.extra,
    id: r.id,
    name: r.name,
    primary: r.primary_color,
    secondary: r.secondary_color,
    background: r.background_color,
    text: r.text_color,
  }));
}
export async function saveTheme(weddingId: string, t: Theme) {
  const sb = requireSupabase();
  const { error } = await sb.from('themes').insert({
    wedding_id: weddingId,
    name: t.name,
    primary_color: t.primary,
    secondary_color: t.secondary,
    background_color: t.background,
    text_color: t.text,
    extra: { button: t.button, buttonText: t.buttonText, icon: t.icon, decor: t.decor },
  });
  if (error) throw error;
}
export async function deleteTheme(id: string) {
  const sb = requireSupabase();
  const { error } = await sb.from('themes').delete().eq('id', id);
  if (error) throw error;
}

// ---- Section templates ----
export interface TemplateRow {
  id: string;
  name: string;
  section_type: string;
  section: Section;
  created_at: string;
}
export async function listTemplates(weddingId: string): Promise<TemplateRow[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('section_templates')
    .select('*')
    .eq('wedding_id', weddingId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as TemplateRow[];
}
export async function saveTemplate(weddingId: string, name: string, section: Section) {
  const sb = requireSupabase();
  const { error } = await sb
    .from('section_templates')
    .insert({ wedding_id: weddingId, name, section_type: section.type, section });
  if (error) throw error;
}
export async function deleteTemplate(id: string) {
  const sb = requireSupabase();
  const { error } = await sb.from('section_templates').delete().eq('id', id);
  if (error) throw error;
}

// ---- Guests ----
export interface GuestRow {
  id: string;
  wedding_id: string;
  full_name: string;
  salutation: string;
  display_name: string;
  group_name: string;
  invited_count: number;
  phone: string;
  email: string;
  note: string;
  created_at: string;
  invitations?: {
    token: string;
    send_status: 'not_sent' | 'sent' | 'opened';
    channel: string;
    sent_at: string | null;
    open_count: number;
    last_opened_at: string | null;
  } | null;
  rsvp_responses?: { attending: boolean; companions: number; vegetarian: number }[];
}
export type GuestInput = Pick<
  GuestRow,
  'full_name' | 'salutation' | 'display_name' | 'group_name' | 'invited_count' | 'phone' | 'email' | 'note'
>;

export async function listGuests(weddingId: string): Promise<GuestRow[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('guests')
    .select(
      '*, invitations(token, send_status, channel, sent_at, open_count, last_opened_at), rsvp_responses(attending, companions, vegetarian)',
    )
    .eq('wedding_id', weddingId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data as GuestRow[]).map((g) => ({
    ...g,
    invitations: Array.isArray(g.invitations) ? (g.invitations[0] ?? null) : g.invitations,
  }));
}
export async function upsertGuest(weddingId: string, g: GuestInput, id?: string) {
  const sb = requireSupabase();
  if (id) {
    const { error } = await sb.from('guests').update(g).eq('id', id);
    if (error) throw error;
  } else {
    const { error } = await sb.from('guests').insert({ ...g, wedding_id: weddingId });
    if (error) throw error;
  }
}
export async function insertGuests(weddingId: string, rows: GuestInput[]) {
  const sb = requireSupabase();
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200).map((r) => ({ ...r, wedding_id: weddingId }));
    const { error } = await sb.from('guests').insert(chunk);
    if (error) throw error;
  }
}
export async function deleteGuests(ids: string[]) {
  const sb = requireSupabase();
  const { error } = await sb.from('guests').delete().in('id', ids);
  if (error) throw error;
}
export async function markInvitationSent(guestIds: string[], channel: string) {
  const sb = requireSupabase();
  const { error } = await sb
    .from('invitations')
    .update({ send_status: 'sent', channel, sent_at: new Date().toISOString() })
    .in('guest_id', guestIds)
    .eq('send_status', 'not_sent');
  if (error) throw error;
}
export async function regenerateToken(guestId: string) {
  const sb = requireSupabase();
  const { data: tok, error: e1 } = await sb.rpc('random_token');
  if (e1) throw e1;
  const { error } = await sb.from('invitations').update({ token: tok }).eq('guest_id', guestId);
  if (error) throw error;
}

// ---- RSVP ----
export interface RsvpRow {
  id: string;
  guest_id: string | null;
  name: string;
  phone: string;
  attending: boolean;
  companions: number;
  children: number;
  vegetarian: number;
  note: string;
  created_at: string;
  updated_at: string;
  guests?: { full_name: string; group_name: string; display_name: string } | null;
}
export async function listRsvps(weddingId: string): Promise<RsvpRow[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('rsvp_responses')
    .select('*, guests(full_name, group_name, display_name)')
    .eq('wedding_id', weddingId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data as RsvpRow[];
}
export async function deleteRsvp(id: string) {
  const sb = requireSupabase();
  const { error } = await sb.from('rsvp_responses').delete().eq('id', id);
  if (error) throw error;
}
export interface RsvpStats {
  guests: number;
  invited_people: number;
  responses: number;
  attending: number;
  declined: number;
  no_response: number;
  expected_people: number;
  children: number;
  vegetarian: number;
}
export async function fetchRsvpStats(weddingId: string): Promise<RsvpStats> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc('rsvp_stats', { p_wedding_id: weddingId });
  if (error) throw error;
  return data as RsvpStats;
}

// ---- Wishes ----
export interface WishRow {
  id: string;
  name: string;
  message: string;
  status: 'pending' | 'approved' | 'hidden';
  created_at: string;
  guest_id: string | null;
}
export async function listWishes(weddingId: string): Promise<WishRow[]> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from('wedding_wishes')
    .select('id, name, message, status, created_at, guest_id')
    .eq('wedding_id', weddingId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as WishRow[];
}
export async function setWishStatus(ids: string[], status: WishRow['status']) {
  const sb = requireSupabase();
  const { error } = await sb.from('wedding_wishes').update({ status }).in('id', ids);
  if (error) throw error;
}
export async function deleteWishes(ids: string[]) {
  const sb = requireSupabase();
  const { error } = await sb.from('wedding_wishes').delete().in('id', ids);
  if (error) throw error;
}

// ---- Auth ----
export async function getSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}
