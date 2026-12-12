-- =====================================================================
-- Wedding Invitation – schema khởi tạo
-- Chạy file này trong Supabase SQL Editor (hoặc `supabase db push`).
-- Có thể chạy lại an toàn (idempotent) với hầu hết các đối tượng.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- 1. WEDDING SETTINGS (thiết kế: bản nháp + bản công khai)
--    Sections, Elements, Gift settings… nằm trong draft_config/published_config
--    dưới dạng JSON có cấu trúc (xem src/config/types.ts) để bản nháp và bản
--    xuất bản luôn tách biệt và có thể lưu phiên bản nguyên khối.
-- ---------------------------------------------------------------------
create table if not exists public.weddings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,40}$'),
  draft_config jsonb not null default '{}'::jsonb,
  published_config jsonb,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. THEMES (bảng màu tự tạo của người dùng; theme có sẵn nằm trong code)
create table if not exists public.themes (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  primary_color text not null,
  secondary_color text not null,
  background_color text not null,
  text_color text not null,
  extra jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 3. SECTION TEMPLATES (lưu section thành mẫu để tái sử dụng – gồm cả elements)
create table if not exists public.section_templates (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  section_type text not null,
  section jsonb not null,
  created_at timestamptz not null default now()
);

-- 4. MEDIA ASSETS
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  kind text not null default 'photo'
    check (kind in ('photo','portrait','venue','decor','icon','font','qr','audio','other')),
  name text not null,
  path text not null,
  url text not null,
  mime text,
  size_bytes bigint,
  width int,
  height int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists media_assets_wedding_idx on public.media_assets(wedding_id, kind);

-- 5. GUESTS
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 120),
  salutation text not null default '' check (char_length(salutation) <= 60),
  display_name text not null default '' check (char_length(display_name) <= 160),
  group_name text not null default '' check (char_length(group_name) <= 60),
  invited_count int not null default 1 check (invited_count between 1 and 50),
  phone text not null default '' check (char_length(phone) <= 30),
  email text not null default '' check (char_length(email) <= 160),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists guests_wedding_idx on public.guests(wedding_id);

-- 6. INVITATIONS (link cá nhân hóa bằng token ngẫu nhiên, khó đoán)
create or replace function public.random_token() returns text
language sql volatile as $$
  select translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_')
$$;

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  guest_id uuid not null unique references public.guests(id) on delete cascade,
  token text not null unique default public.random_token(),
  send_status text not null default 'not_sent' check (send_status in ('not_sent','sent','opened')),
  channel text not null default '',
  sent_at timestamptz,
  first_opened_at timestamptz,
  last_opened_at timestamptz,
  open_count int not null default 0,
  created_at timestamptz not null default now()
);

create or replace function public.create_invitation_for_guest() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.invitations (wedding_id, guest_id) values (new.wedding_id, new.id)
  on conflict (guest_id) do nothing;
  return new;
end $$;

drop trigger if exists guests_create_invitation on public.guests;
create trigger guests_create_invitation after insert on public.guests
for each row execute function public.create_invitation_for_guest();

-- 7. RSVP RESPONSES
create table if not exists public.rsvp_responses (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  phone text not null default '' check (char_length(phone) <= 30),
  attending boolean not null,
  companions int not null default 0 check (companions between 0 and 20),
  children int not null default 0 check (children between 0 and 20),
  vegetarian int not null default 0 check (vegetarian between 0 and 40),
  note text not null default '' check (char_length(note) <= 1000),
  client_key text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists rsvp_one_per_guest on public.rsvp_responses(guest_id) where guest_id is not null;
create index if not exists rsvp_wedding_idx on public.rsvp_responses(wedding_id, created_at desc);

-- 8. WEDDING WISHES
create table if not exists public.wedding_wishes (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete set null,
  name text not null check (char_length(name) between 1 and 80),
  message text not null check (char_length(message) between 2 and 1000),
  status text not null default 'pending' check (status in ('pending','approved','hidden')),
  client_key text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists wishes_wedding_idx on public.wedding_wishes(wedding_id, status, created_at desc);

-- 9. PUBLISHED VERSIONS (lịch sử phiên bản: mỗi lần xuất bản + ảnh chụp thủ công)
create table if not exists public.published_versions (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings(id) on delete cascade,
  kind text not null default 'publish' check (kind in ('publish','snapshot')),
  label text not null default '',
  config jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists versions_wedding_idx on public.published_versions(wedding_id, created_at desc);

-- updated_at tự động
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists weddings_touch on public.weddings;
create trigger weddings_touch before update on public.weddings for each row execute function public.touch_updated_at();
drop trigger if exists guests_touch on public.guests;
create trigger guests_touch before update on public.guests for each row execute function public.touch_updated_at();
drop trigger if exists media_touch on public.media_assets;
create trigger media_touch before update on public.media_assets for each row execute function public.touch_updated_at();

-- =====================================================================
-- ROW LEVEL SECURITY – chỉ chủ thiệp (owner) truy cập trực tiếp bảng.
-- Khách mời (anon) chỉ dùng các hàm RPC an toàn bên dưới.
-- =====================================================================
create or replace function public.is_wedding_owner(wid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.weddings w where w.id = wid and w.owner_id = auth.uid())
$$;

alter table public.weddings enable row level security;
alter table public.themes enable row level security;
alter table public.section_templates enable row level security;
alter table public.media_assets enable row level security;
alter table public.guests enable row level security;
alter table public.invitations enable row level security;
alter table public.rsvp_responses enable row level security;
alter table public.wedding_wishes enable row level security;
alter table public.published_versions enable row level security;

drop policy if exists weddings_owner_select on public.weddings;
create policy weddings_owner_select on public.weddings for select to authenticated using (owner_id = auth.uid());
drop policy if exists weddings_owner_update on public.weddings;
create policy weddings_owner_update on public.weddings for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
-- Không có policy INSERT/DELETE trực tiếp: tạo thiệp qua RPC claim_wedding.

do $$
declare t text;
begin
  foreach t in array array['themes','section_templates','media_assets','guests','invitations',
                           'rsvp_responses','wedding_wishes','published_versions']
  loop
    execute format('drop policy if exists %I on public.%I', t || '_owner_all', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_wedding_owner(wedding_id)) with check (public.is_wedding_owner(wedding_id))',
      t || '_owner_all', t);
  end loop;
end $$;

-- Không cấp quyền bảng cho anon
revoke all on public.weddings, public.themes, public.section_templates, public.media_assets, public.guests,
  public.invitations, public.rsvp_responses, public.wedding_wishes, public.published_versions from anon;

-- =====================================================================
-- RPC CÔNG KHAI (security definer – chỉ trả về dữ liệu được phép)
-- =====================================================================

-- Thiệp đã xuất bản (KHÔNG bao giờ trả bản nháp)
create or replace function public.get_published_wedding(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('config', w.published_config, 'published_at', w.published_at)
  from public.weddings w
  where w.slug = p_slug and w.is_published and w.published_config is not null
$$;

-- Thông tin SEO tối thiểu cho edge function (không chứa dữ liệu khách)
create or replace function public.get_published_seo(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(w.published_config->'seo', '{}'::jsonb)
         || jsonb_build_object(
              'couple', w.published_config->'couple',
              'heroImage', (select s->'data'->'image'->>'url'
                              from jsonb_array_elements(coalesce(w.published_config->'sections', '[]'::jsonb)) s
                             where s->>'type' = 'hero' and coalesce((s->>'hidden')::boolean, false) = false
                             limit 1))
  from public.weddings w
  where w.slug = p_slug and w.is_published and w.published_config is not null
$$;

-- Mở link cá nhân hóa
create or replace function public.get_invitation(p_slug text, p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_inv public.invitations;
  v_guest public.guests;
  v_rsvp public.rsvp_responses;
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 64 then return null; end if;
  select i.* into v_inv from public.invitations i
    join public.weddings w on w.id = i.wedding_id
   where i.token = p_token and w.slug = p_slug and w.is_published;
  if not found then return null; end if;
  select * into v_guest from public.guests where id = v_inv.guest_id;
  select * into v_rsvp from public.rsvp_responses where guest_id = v_inv.guest_id;

  update public.invitations
     set open_count = open_count + 1,
         last_opened_at = now(),
         first_opened_at = coalesce(first_opened_at, now()),
         send_status = 'opened'
   where id = v_inv.id;

  return jsonb_build_object(
    'displayName', coalesce(nullif(v_guest.display_name, ''), trim(v_guest.salutation || ' ' || v_guest.full_name)),
    'salutation', v_guest.salutation,
    'invitedCount', v_guest.invited_count,
    'token', v_inv.token,
    'rsvp', case when v_rsvp.id is null then null else jsonb_build_object(
      'attending', v_rsvp.attending, 'companions', v_rsvp.companions, 'children', v_rsvp.children,
      'vegetarian', v_rsvp.vegetarian, 'note', v_rsvp.note, 'name', v_rsvp.name, 'phone', v_rsvp.phone) end
  );
end $$;

-- Gửi RSVP (chống spam, chống trùng lặp, kiểm tra hạn chót)
create or replace function public.submit_rsvp(
  p_slug text, p_token text, p_name text, p_phone text, p_attending boolean,
  p_companions int, p_children int, p_vegetarian int, p_note text, p_client_key text
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_w public.weddings;
  v_guest_id uuid;
  v_deadline timestamptz;
  v_name text := left(regexp_replace(btrim(coalesce(p_name, '')), '[[:cntrl:]]', '', 'g'), 120);
  v_phone text := left(regexp_replace(coalesce(p_phone, ''), '[^0-9+ .()-]', '', 'g'), 30);
  v_note text := left(regexp_replace(btrim(coalesce(p_note, '')), '[\x01-\x08\x0B\x0C\x0E-\x1F]', '', 'g'), 1000);
  v_key text := left(coalesce(p_client_key, ''), 64);
  v_comp int := greatest(0, least(20, coalesce(p_companions, 0)));
  v_child int := greatest(0, least(20, coalesce(p_children, 0)));
  v_veg int := greatest(0, least(40, coalesce(p_vegetarian, 0)));
  v_existing uuid;
begin
  select * into v_w from public.weddings where slug = p_slug and is_published;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if char_length(v_name) < 1 then return jsonb_build_object('ok', false, 'error', 'name_required'); end if;
  if p_attending is null then return jsonb_build_object('ok', false, 'error', 'attending_required'); end if;

  begin
    v_deadline := nullif(v_w.published_config->'rsvp'->>'deadline', '')::timestamptz;
  exception when others then v_deadline := null; end;
  if v_deadline is not null and now() > v_deadline then
    return jsonb_build_object('ok', false, 'error', 'closed');
  end if;

  if not p_attending then v_comp := 0; v_child := 0; v_veg := 0; end if;
  if v_veg > v_comp + 1 then v_veg := v_comp + 1; end if;

  -- Giới hạn tần suất
  if (select count(*) from public.rsvp_responses
       where wedding_id = v_w.id and created_at > now() - interval '1 minute') > 40 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;
  if v_key <> '' and (select count(*) from public.rsvp_responses
       where wedding_id = v_w.id and client_key = v_key and updated_at > now() - interval '10 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;

  if p_token is not null and p_token <> '' then
    select i.guest_id into v_guest_id from public.invitations i where i.token = p_token and i.wedding_id = v_w.id;
  end if;

  if v_guest_id is not null then
    insert into public.rsvp_responses (wedding_id, guest_id, name, phone, attending, companions, children, vegetarian, note, client_key)
    values (v_w.id, v_guest_id, v_name, v_phone, p_attending, v_comp, v_child, v_veg, v_note, v_key)
    on conflict (guest_id) where guest_id is not null do update
      set name = excluded.name, phone = excluded.phone, attending = excluded.attending,
          companions = excluded.companions, children = excluded.children, vegetarian = excluded.vegetarian,
          note = excluded.note, client_key = excluded.client_key, updated_at = now();
    return jsonb_build_object('ok', true, 'updated', true);
  end if;

  -- Link chung: gộp phản hồi trùng (cùng tên + SĐT, hoặc cùng thiết bị + tên) thay vì tạo bản ghi mới
  select id into v_existing from public.rsvp_responses
   where wedding_id = v_w.id and guest_id is null
     and lower(name) = lower(v_name)
     and ((v_phone <> '' and phone = v_phone) or (v_key <> '' and client_key = v_key))
   order by created_at desc limit 1;

  if v_existing is not null then
    update public.rsvp_responses
       set attending = p_attending, companions = v_comp, children = v_child, vegetarian = v_veg,
           note = v_note, phone = v_phone, updated_at = now()
     where id = v_existing;
    return jsonb_build_object('ok', true, 'updated', true);
  end if;

  insert into public.rsvp_responses (wedding_id, name, phone, attending, companions, children, vegetarian, note, client_key)
  values (v_w.id, v_name, v_phone, p_attending, v_comp, v_child, v_veg, v_note, v_key);
  return jsonb_build_object('ok', true, 'updated', false);
end $$;

-- Gửi lời chúc
create or replace function public.submit_wish(
  p_slug text, p_token text, p_name text, p_message text, p_client_key text
) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  v_w public.weddings;
  v_guest_id uuid;
  v_name text := left(regexp_replace(btrim(coalesce(p_name, '')), '[[:cntrl:]]', '', 'g'), 80);
  v_msg text := left(regexp_replace(btrim(coalesce(p_message, '')), '[\x01-\x08\x0B\x0C\x0E-\x1F]', '', 'g'), 1000);
  v_key text := left(coalesce(p_client_key, ''), 64);
  v_status text;
begin
  select * into v_w from public.weddings where slug = p_slug and is_published;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if char_length(v_name) < 1 then return jsonb_build_object('ok', false, 'error', 'name_required'); end if;
  if char_length(v_msg) < 2 then return jsonb_build_object('ok', false, 'error', 'message_required'); end if;
  if v_msg ~* '(https?://|www\.)' then return jsonb_build_object('ok', false, 'error', 'links_not_allowed'); end if;

  if (select count(*) from public.wedding_wishes
       where wedding_id = v_w.id and created_at > now() - interval '1 minute') > 30 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;
  if v_key <> '' and (select count(*) from public.wedding_wishes
       where wedding_id = v_w.id and client_key = v_key and created_at > now() - interval '10 minutes') >= 3 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;
  -- Trùng lặp: cùng tên + cùng nội dung → coi như đã gửi
  if exists (select 1 from public.wedding_wishes
              where wedding_id = v_w.id and lower(name) = lower(v_name) and message = v_msg) then
    return jsonb_build_object('ok', true, 'duplicate', true,
      'pending', coalesce((v_w.published_config->'wishes'->>'moderation')::boolean, true));
  end if;

  if p_token is not null and p_token <> '' then
    select guest_id into v_guest_id from public.invitations where token = p_token and wedding_id = v_w.id;
  end if;

  v_status := case when coalesce((v_w.published_config->'wishes'->>'moderation')::boolean, true)
                   then 'pending' else 'approved' end;
  insert into public.wedding_wishes (wedding_id, guest_id, name, message, status, client_key)
  values (v_w.id, v_guest_id, v_name, v_msg, v_status, v_key);
  return jsonb_build_object('ok', true, 'pending', v_status = 'pending');
end $$;

-- Chỉ công khai lời chúc đã được duyệt
create or replace function public.get_public_wishes(p_slug text, p_limit int default 60, p_offset int default 0)
returns table (name text, message text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select ww.name, ww.message, ww.created_at
  from public.wedding_wishes ww
  join public.weddings w on w.id = ww.wedding_id
  where w.slug = p_slug and w.is_published and ww.status = 'approved'
  order by ww.created_at desc
  limit least(greatest(coalesce(p_limit, 60), 1), 200) offset greatest(coalesce(p_offset, 0), 0)
$$;

-- =====================================================================
-- RPC QUẢN TRỊ
-- =====================================================================

-- Tạo (nhận) thiệp cho tài khoản đang đăng nhập. Mỗi slug chỉ có 1 chủ.
create or replace function public.claim_wedding(p_slug text, p_config jsonb) returns public.weddings
language plpgsql volatile security definer set search_path = public as $$
declare v public.weddings;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into v from public.weddings where slug = p_slug;
  if found then
    if v.owner_id <> auth.uid() then raise exception 'slug_owned_by_another_account'; end if;
    return v;
  end if;
  insert into public.weddings (owner_id, slug, draft_config) values (auth.uid(), p_slug, p_config) returning * into v;
  return v;
end $$;

create or replace function public.publish_wedding(p_wedding_id uuid, p_label text default '') returns timestamptz
language plpgsql volatile security definer set search_path = public as $$
declare v_now timestamptz := now();
begin
  if not public.is_wedding_owner(p_wedding_id) then raise exception 'forbidden'; end if;
  update public.weddings
     set published_config = draft_config, is_published = true, published_at = v_now
   where id = p_wedding_id;
  insert into public.published_versions (wedding_id, kind, label, config)
  select id, 'publish', coalesce(nullif(p_label, ''), 'Xuất bản ' || to_char(v_now at time zone 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY HH24:MI')), draft_config
  from public.weddings where id = p_wedding_id;
  -- giữ tối đa 50 phiên bản gần nhất
  delete from public.published_versions where id in (
    select id from public.published_versions where wedding_id = p_wedding_id
    order by created_at desc offset 50);
  return v_now;
end $$;

create or replace function public.unpublish_wedding(p_wedding_id uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_wedding_owner(p_wedding_id) then raise exception 'forbidden'; end if;
  update public.weddings set is_published = false where id = p_wedding_id;
end $$;

-- Thống kê RSVP
create or replace function public.rsvp_stats(p_wedding_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_wedding_owner(p_wedding_id) then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'guests', (select count(*) from public.guests where wedding_id = p_wedding_id),
    'invited_people', (select coalesce(sum(invited_count), 0) from public.guests where wedding_id = p_wedding_id),
    'responses', (select count(*) from public.rsvp_responses where wedding_id = p_wedding_id),
    'attending', (select count(*) from public.rsvp_responses where wedding_id = p_wedding_id and attending),
    'declined', (select count(*) from public.rsvp_responses where wedding_id = p_wedding_id and not attending),
    'no_response', (select count(*) from public.guests g where g.wedding_id = p_wedding_id
                     and not exists (select 1 from public.rsvp_responses r where r.guest_id = g.id)),
    'expected_people', (select coalesce(sum(1 + companions), 0) from public.rsvp_responses where wedding_id = p_wedding_id and attending),
    'children', (select coalesce(sum(children), 0) from public.rsvp_responses where wedding_id = p_wedding_id and attending),
    'vegetarian', (select coalesce(sum(vegetarian), 0) from public.rsvp_responses where wedding_id = p_wedding_id and attending)
  ) into r;
  return r;
end $$;

-- Quyền thực thi
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.get_published_wedding(text) to anon, authenticated;
grant execute on function public.get_published_seo(text) to anon, authenticated;
grant execute on function public.get_invitation(text, text) to anon, authenticated;
grant execute on function public.submit_rsvp(text, text, text, text, boolean, int, int, int, text, text) to anon, authenticated;
grant execute on function public.submit_wish(text, text, text, text, text) to anon, authenticated;
grant execute on function public.get_public_wishes(text, int, int) to anon, authenticated;
grant execute on function public.claim_wedding(text, jsonb) to authenticated;
grant execute on function public.publish_wedding(uuid, text) to authenticated;
grant execute on function public.unpublish_wedding(uuid) to authenticated;
grant execute on function public.rsvp_stats(uuid) to authenticated;
grant execute on function public.is_wedding_owner(uuid) to authenticated;
grant execute on function public.random_token() to authenticated;

-- =====================================================================
-- STORAGE – bucket "media" (đọc công khai, chỉ chủ thiệp được ghi)
-- Đường dẫn file: <wedding_id>/<kind>/<tên-file>
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 26214400,
  array['image/jpeg','image/png','image/webp','image/gif','image/svg+xml','image/avif',
        'audio/mp4','audio/x-m4a','audio/m4a','audio/aac','audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/wave',
        'font/ttf','font/otf','font/woff','font/woff2','application/font-woff','application/x-font-ttf',
        'application/x-font-otf','application/vnd.ms-opentype','application/octet-stream']
)
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists media_owner_insert on storage.objects;
create policy media_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_wedding_owner(((storage.foldername(name))[1])::uuid));

drop policy if exists media_owner_update on storage.objects;
create policy media_owner_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_wedding_owner(((storage.foldername(name))[1])::uuid));

drop policy if exists media_owner_delete on storage.objects;
create policy media_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_wedding_owner(((storage.foldername(name))[1])::uuid));

drop policy if exists media_owner_select on storage.objects;
create policy media_owner_select on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_wedding_owner(((storage.foldername(name))[1])::uuid));

-- =====================================================================
-- REALTIME – trang quản trị nhận RSVP / lời chúc mới ngay lập tức (RLS vẫn áp dụng)
-- =====================================================================
do $$
begin
  begin
    alter publication supabase_realtime add table public.rsvp_responses;
  exception when duplicate_object then null; when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.wedding_wishes;
  exception when duplicate_object then null; when undefined_object then null;
  end;
end $$;
