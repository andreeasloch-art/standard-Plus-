-- Harem24 – Basisschema (Ausbaustufe 1)
-- Auth über Supabase Auth (auth.users). Alle Tabellen mit Row Level Security.

create extension if not exists "pgcrypto";
create extension if not exists postgis;

-- ───────────── Enums ─────────────
create type gender as enum ('frau', 'mann', 'divers');
create type offer_type as enum ('erotik', 'begleitung', 'travel', 'sugar');
create type live_status as enum ('live', 'online', 'available_today', 'traveling', 'offline');
create type price_unit as enum ('stunde', 'abend', 'nacht', 'wochenende', 'reise', 'monat');
create type verification_state as enum ('none', 'draft', 'pending', 'approved', 'rejected');
create type chat_pricing_mode as enum ('free', 'per_message', 'per_minute');
create type ledger_kind as enum ('topup', 'chat_message', 'chat_minute', 'tip', 'ppv_unlock', 'super_like', 'private_show', 'payout', 'refund', 'commission');
create type staff_role as enum ('moderator', 'admin');

-- ───────────── Accounts ─────────────
create table public.accounts (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-zA-Z0-9_.-]{3,20}$'),
  is_client boolean not null default true,
  is_provider boolean not null default false,
  gender gender,
  birthdate date not null check (birthdate <= (current_date - interval '18 years')),
  city text,
  premium_until timestamptz,
  incognito boolean not null default false,
  age_verified_at timestamptz,          -- gesetzt NUR durch AVS-Webhook (service role)
  age_verification_provider text,
  created_at timestamptz not null default now()
);

create table public.staff (
  account_id uuid primary key references public.accounts on delete cascade,
  role staff_role not null
);

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where account_id = auth.uid());
$$;

-- ───────────── Anbieter-Profile ─────────────
create table public.provider_profiles (
  account_id uuid primary key references public.accounts on delete cascade,
  slug text unique not null,
  display_name text not null,
  headline text,
  about text,
  city text not null,
  region text,
  location geography(point),
  languages text[] not null default '{}',
  offers offer_type[] not null default '{}',
  height_cm int, figure text, hair text, eyes text,
  likes text[] not null default '{}',
  no_gos text[] not null default '{}',
  status live_status not null default 'offline',
  travel_destination text,
  available_from timestamptz,
  verified boolean not null default false,      -- nur durch Staff/Trigger
  vip boolean not null default false,
  top_listing_until timestamptz,
  chat_pricing chat_pricing_mode not null default 'free',
  chat_price_tokens int not null default 0 check (chat_price_tokens >= 0),
  private_show_tokens_per_min int not null default 30,
  subscription_eur numeric(8,2),
  published boolean not null default false,
  emergency_contact_name text,
  emergency_contact_phone text,
  updated_at timestamptz not null default now()
);
create index on public.provider_profiles using gist (location);
create index on public.provider_profiles (status) where published;

create table public.provider_prices (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.provider_profiles on delete cascade,
  offer offer_type not null,
  unit price_unit not null,
  eur numeric(10,2) not null check (eur >= 0)
);

create table public.availability (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.provider_profiles on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  kind text not null default 'available' check (kind in ('available', 'blocked', 'travel')),
  note text
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.provider_profiles on delete cascade,
  storage_path text not null,                 -- privater Bucket `media`, Auslieferung nur via signierter URL
  kind text not null check (kind in ('image', 'video', 'intro')),
  visibility text not null default 'public' check (visibility in ('public', 'subscribers', 'ppv')),
  ppv_tokens int,
  approved boolean not null default false,    -- Moderation
  created_at timestamptz not null default now()
);

-- Jede Person in Inhalten (Co-Performer) braucht eigene KYC + Einverständnis
create table public.media_performers (
  media_id uuid references public.media on delete cascade,
  performer_account_id uuid references public.accounts,
  consent_signed_at timestamptz not null,
  primary key (media_id, performer_account_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  author_id uuid not null references public.accounts on delete cascade,
  rating int not null check (rating between 1 and 5),
  text text,
  verified_booking boolean not null default false,
  created_at timestamptz not null default now(),
  unique (provider_id, author_id)
);

-- ───────────── Verifizierung (KYC) ─────────────
create table public.verifications (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts on delete cascade,
  state verification_state not null default 'draft',
  offers offer_type[] not null default '{}',
  id_front_path text, id_back_path text, selfie_video_path text,   -- privater Bucket `kyc`
  prostschg_path text, prostschg_number text, prostschg_valid_until date,
  consents text[] not null default '{}',
  submitted_at timestamptz,
  reviewed_by uuid references public.accounts,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now()
);

-- Freigabe setzt verified-Flag
create or replace function public.on_verification_reviewed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.state = 'approved' and old.state <> 'approved' then
    update provider_profiles set verified = true where account_id = new.account_id;
    update accounts set is_provider = true where id = new.account_id;
  elsif new.state <> 'approved' then
    update provider_profiles set verified = false, published = false where account_id = new.account_id;
  end if;
  return new;
end $$;
create trigger verification_reviewed after update of state on public.verifications
  for each row execute function public.on_verification_reviewed();

-- ───────────── Discovery ─────────────
create table public.likes (
  liker_id uuid references public.accounts on delete cascade,
  liked_id uuid references public.accounts on delete cascade,
  super boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (liker_id, liked_id)
);

create view public.matches as
  select a.liker_id as a_id, a.liked_id as b_id, greatest(a.created_at, b.created_at) as matched_at
  from likes a join likes b on a.liker_id = b.liked_id and a.liked_id = b.liker_id
  where a.liker_id < a.liked_id;

-- "hat dein Profil angesehen" – nur echte Besuche, nie bei Inkognito
create table public.profile_views (
  viewer_id uuid references public.accounts on delete cascade,
  provider_id uuid references public.provider_profiles on delete cascade,
  viewed_at timestamptz not null default now()
);

create table public.blocks (
  blocker_id uuid references public.accounts on delete cascade,
  blocked_id uuid references public.accounts on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.accounts on delete set null,
  target_id uuid not null references public.accounts on delete cascade,
  reason text not null,
  details text,
  priority boolean not null default false,
  status text not null default 'open' check (status in ('open', 'in_review', 'closed')),
  created_at timestamptz not null default now()
);

-- ───────────── Chat ─────────────
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.accounts on delete cascade,
  provider_id uuid not null references public.provider_profiles on delete cascade,
  created_at timestamptz not null default now(),
  unique (client_id, provider_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid not null references public.accounts on delete cascade,
  kind text not null check (kind in ('text', 'image', 'voice', 'tip', 'ppv', 'system')),
  body text,
  media_path text,
  tokens int,
  auto_greeting boolean not null default false,  -- vorab von der Anbieterin hinterlegt, im UI gekennzeichnet
  created_at timestamptz not null default now()
);
create index on public.messages (conversation_id, created_at);

create table public.message_unlocks (
  message_id uuid references public.messages on delete cascade,
  account_id uuid references public.accounts on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, account_id)
);

-- ───────────── Wallet (Ledger, append-only) ─────────────
create table public.wallet_ledger (
  id bigint generated always as identity primary key,
  account_id uuid not null references public.accounts on delete restrict,
  kind ledger_kind not null,
  tokens int not null,                        -- + Gutschrift / − Belastung
  counterparty_id uuid references public.accounts,
  ref text,
  created_at timestamptz not null default now()
);
create index on public.wallet_ledger (account_id, created_at desc);

create view public.wallet_balances as
  select account_id, coalesce(sum(tokens), 0)::int as balance from wallet_ledger group by account_id;

create table public.token_orders (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts,
  provider text not null check (provider in ('ccbill', 'segpay', 'verotel')),
  tokens int not null, eur numeric(8,2) not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  external_id text unique,
  created_at timestamptz not null default now()
);

-- Atomare Ausgabe: belastet Kund:in, schreibt Anbieter:in abzüglich Provision gut.
create or replace function public.spend_tokens(p_tokens int, p_kind ledger_kind, p_provider uuid, p_ref text, p_commission numeric default 0.30)
returns int language plpgsql security definer set search_path = public as $$
declare bal int;
begin
  if p_tokens <= 0 then raise exception 'invalid amount'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select coalesce(sum(tokens), 0) into bal from wallet_ledger where account_id = auth.uid();
  if bal < p_tokens then raise exception 'insufficient_funds'; end if;
  if exists (select 1 from blocks where blocker_id = p_provider and blocked_id = auth.uid()) then
    raise exception 'blocked';
  end if;
  insert into wallet_ledger (account_id, kind, tokens, counterparty_id, ref) values (auth.uid(), p_kind, -p_tokens, p_provider, p_ref);
  if p_provider is not null then
    insert into wallet_ledger (account_id, kind, tokens, counterparty_id, ref)
      values (p_provider, p_kind, floor(p_tokens * (1 - p_commission))::int, auth.uid(), p_ref);
  end if;
  return bal - p_tokens;
end $$;

-- ───────────── RLS ─────────────
alter table public.accounts enable row level security;
alter table public.staff enable row level security;
alter table public.provider_profiles enable row level security;
alter table public.provider_prices enable row level security;
alter table public.availability enable row level security;
alter table public.media enable row level security;
alter table public.media_performers enable row level security;
alter table public.reviews enable row level security;
alter table public.verifications enable row level security;
alter table public.likes enable row level security;
alter table public.profile_views enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.message_unlocks enable row level security;
alter table public.wallet_ledger enable row level security;
alter table public.token_orders enable row level security;

-- Erwachseneninhalte nur für altersverifizierte Accounts (JMStV)
create or replace function public.is_age_verified() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from accounts where id = auth.uid() and age_verified_at is not null);
$$;

create policy "own account" on public.accounts for select using (id = auth.uid() or is_staff());
create policy "update own account" on public.accounts for update using (id = auth.uid())
  with check (id = auth.uid());
-- age_verified_at / premium_until nicht durch Nutzer:innen änderbar:
revoke update (age_verified_at, age_verification_provider, premium_until) on public.accounts from authenticated;

create policy "staff self" on public.staff for select using (account_id = auth.uid());

create policy "published profiles visible to verified adults" on public.provider_profiles for select
  using ((published and verified and is_age_verified()
          and not exists (select 1 from blocks where blocker_id = account_id and blocked_id = auth.uid()))
         or account_id = auth.uid() or is_staff());
create policy "edit own profile" on public.provider_profiles for update using (account_id = auth.uid())
  with check (account_id = auth.uid());
create policy "create own profile" on public.provider_profiles for insert with check (account_id = auth.uid());
revoke update (verified, vip, top_listing_until) on public.provider_profiles from authenticated;

create policy "prices read" on public.provider_prices for select using (is_age_verified() or account_id = auth.uid());
create policy "prices own" on public.provider_prices for all using (account_id = auth.uid()) with check (account_id = auth.uid());
create policy "availability read" on public.availability for select using (is_age_verified() or account_id = auth.uid());
create policy "availability own" on public.availability for all using (account_id = auth.uid()) with check (account_id = auth.uid());

create policy "media metadata read" on public.media for select
  using ((approved and is_age_verified()) or account_id = auth.uid() or is_staff());
create policy "media own" on public.media for all using (account_id = auth.uid()) with check (account_id = auth.uid() and approved = false);

create policy "reviews read" on public.reviews for select using (is_age_verified());
create policy "reviews write" on public.reviews for insert with check (author_id = auth.uid());

create policy "verification own" on public.verifications for select using (account_id = auth.uid() or is_staff());
create policy "verification create" on public.verifications for insert with check (account_id = auth.uid() and state in ('draft', 'pending'));
create policy "verification staff review" on public.verifications for update using (is_staff());

create policy "likes own" on public.likes for all using (liker_id = auth.uid()) with check (liker_id = auth.uid());
create policy "likes received" on public.likes for select using (liked_id = auth.uid());

create policy "views insert (not incognito)" on public.profile_views for insert
  with check (viewer_id = auth.uid() and not exists (select 1 from accounts where id = auth.uid() and incognito));
create policy "views provider reads" on public.profile_views for select using (provider_id = auth.uid());

create policy "blocks own" on public.blocks for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy "reports create" on public.reports for insert with check (reporter_id = auth.uid());
create policy "reports staff" on public.reports for select using (is_staff());

create policy "conversation members" on public.conversations for select using (auth.uid() in (client_id, provider_id));
create policy "conversation start" on public.conversations for insert with check (client_id = auth.uid() and is_age_verified()
  and not exists (select 1 from blocks where blocker_id = provider_id and blocked_id = auth.uid()));

create policy "messages members read" on public.messages for select using (
  exists (select 1 from conversations c where c.id = conversation_id and auth.uid() in (c.client_id, c.provider_id)));
-- Kostenpflichtige Nachrichten werden über eine RPC (spend_tokens + insert) geschrieben; direkte Inserts nur bei Gratis-Chat:
create policy "messages send free" on public.messages for insert with check (
  sender_id = auth.uid() and kind in ('text', 'image', 'voice') and exists (
    select 1 from conversations c join provider_profiles p on p.account_id = c.provider_id
    where c.id = conversation_id and auth.uid() in (c.client_id, c.provider_id)
      and (p.chat_pricing = 'free' or auth.uid() = c.provider_id)));

create policy "unlocks own" on public.message_unlocks for select using (account_id = auth.uid());
create policy "ledger own" on public.wallet_ledger for select using (account_id = auth.uid() or is_staff());
create policy "orders own" on public.token_orders for select using (account_id = auth.uid());

-- Realtime für Chat & Live-Status
alter publication supabase_realtime add table public.messages, public.provider_profiles;

-- Storage-Buckets (privat): media, kyc. Zugriff nur über signierte URLs aus Server-Routen.
insert into storage.buckets (id, name, public) values ('media', 'media', false), ('kyc', 'kyc', false)
  on conflict do nothing;
create policy "kyc upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'kyc' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "kyc staff read" on storage.objects for select to authenticated
  using (bucket_id = 'kyc' and public.is_staff());
create policy "media upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
