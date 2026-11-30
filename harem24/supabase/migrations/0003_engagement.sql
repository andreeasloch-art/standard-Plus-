-- Harem24 – Erweiterungen: Trinkgeld, Live-Features, Content, Escort, Dashboard, Kundenbereich

-- ───────────── Trinkgeld ─────────────
create table public.tip_menu_items (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  label text not null check (char_length(label) between 2 and 60),
  tokens int not null check (tokens between 1 and 100000),
  position int not null default 0
);
create table public.tip_goals (
  provider_id uuid primary key references public.provider_profiles on delete cascade,
  title text not null,
  target_tokens int not null check (target_tokens >= 50),
  stream_id uuid
);
alter table public.provider_profiles add column tip_before_first_message int not null default 0 check (tip_before_first_message >= 0);

create table public.tips (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.accounts on delete restrict,
  provider_id uuid not null references public.provider_profiles on delete restrict,
  tokens int not null check (tokens > 0),
  context text not null check (context in ('profil', 'beitrag', 'story', 'nachricht', 'stream')),
  ref_id uuid,               -- Beitrag / Story / Nachricht / Stream
  menu_item_id uuid references public.tip_menu_items on delete set null,
  message text check (char_length(message) <= 140),
  created_at timestamptz not null default now()
);
create index on public.tips (provider_id, created_at desc);
-- Rangliste je Stream: nur echte Trinkgelder
create view public.stream_leaderboard as
  select ref_id as stream_id, from_id, sum(tokens) as tokens from public.tips where context = 'stream' group by ref_id, from_id;

-- ───────────── Live: Sendeplan, Tickets, Spiele, Abstimmung ─────────────
create table public.schedule_slots (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  kind text not null check (kind in ('free', 'ticket')),
  title text not null,
  ticket_tokens int check ((kind = 'ticket') = (ticket_tokens is not null))
);
create table public.tickets (
  slot_id uuid references public.schedule_slots on delete cascade,
  account_id uuid references public.accounts on delete cascade,
  created_at timestamptz not null default now(),
  primary key (slot_id, account_id)
);
create table public.slot_reminders (
  slot_id uuid references public.schedule_slots on delete cascade,
  account_id uuid references public.accounts on delete cascade,
  primary key (slot_id, account_id)
);
create table public.wheel_actions (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  label text not null
);
create table public.toy_connections (
  provider_id uuid primary key references public.provider_profiles on delete cascade,
  vendor text not null default 'lovense',
  external_token_ref text not null,   -- Verweis auf Secret im Vault, nie Klartext
  levels jsonb not null default '{"1":3,"10":10,"50":30}'
);
create table public.model_votes (
  month text not null,                 -- 'YYYY-MM'
  voter_id uuid references public.accounts on delete cascade,
  provider_id uuid references public.provider_profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (month, voter_id)        -- eine Stimme pro Monat
);

-- ───────────── Content ─────────────
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  body text,
  media_id uuid references public.media on delete set null,
  visibility text not null default 'public' check (visibility in ('public', 'subscribers', 'ppv')),
  poll_question text,
  poll_options text[],
  poll_ends_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.poll_votes (
  post_id uuid references public.posts on delete cascade,
  account_id uuid references public.accounts on delete cascade,
  option_index int not null,
  primary key (post_id, account_id)
);
create table public.post_likes (
  post_id uuid references public.posts on delete cascade,
  account_id uuid references public.accounts on delete cascade,
  primary key (post_id, account_id)
);
create table public.subscription_offers (
  provider_id uuid primary key references public.provider_profiles on delete cascade,
  trial_days int not null default 0 check (trial_days between 0 and 30),
  bundle_3m_discount numeric(3,2) not null default 0.10,
  bundle_6m_discount numeric(3,2) not null default 0.20
);
create table public.subscriptions (
  account_id uuid references public.accounts on delete cascade,
  provider_id uuid references public.provider_profiles on delete cascade,
  until timestamptz not null,
  is_trial boolean not null default false,
  primary key (account_id, provider_id)
);
create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  title text not null,
  eur numeric(10,2) not null check (eur > 0),
  fulfilled boolean not null default false
);
-- Geschenke: Versand über Harem24, Adressen nur im Versand-Service (verschlüsselt)
create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.wishlist_items on delete restrict,
  from_id uuid not null references public.accounts on delete restrict,
  status text not null default 'bezahlt' check (status in ('bezahlt', 'bestellt', 'versendet', 'zugestellt')),
  created_at timestamptz not null default now()
);
-- Mediathek: Herkunft jedes Mediums
alter table public.media add column source text not null default 'upload' check (source in ('upload', 'aufnahme', 'story'));

-- ───────────── Escort ─────────────
create table public.tours (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  city text not null,
  country text not null,
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on)
);
create index on public.tours (city, starts_on, ends_on);
-- Duo: beide Seiten müssen bestätigen
create table public.duo_links (
  a_id uuid references public.provider_profiles on delete cascade,
  b_id uuid references public.provider_profiles on delete cascade,
  a_confirmed boolean not null default false,
  b_confirmed boolean not null default false,
  primary key (a_id, b_id),
  check (a_id < b_id)
);
create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.accounts on delete restrict,
  kind text not null check (kind in ('agentur', 'club')),
  name text not null,
  city text not null,
  about text,
  business_verified boolean not null default false   -- Gewerbeprüfung durch Staff
);
-- Anbieter:in entscheidet selbst über die Listung und kann sie jederzeit lösen
create table public.agency_members (
  agency_id uuid references public.agencies on delete cascade,
  provider_id uuid references public.provider_profiles on delete cascade,
  provider_confirmed boolean not null default false,
  primary key (agency_id, provider_id)
);
create table public.client_profiles (
  account_id uuid primary key references public.accounts on delete cascade,
  intro text check (char_length(intro) <= 300),
  age_range text,
  languages text[] not null default '{}'
);
create table public.recently_viewed (
  account_id uuid references public.accounts on delete cascade,
  provider_id uuid references public.provider_profiles on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (account_id, provider_id)
);
-- Bewertungen nur mit abgeschlossener, bezahlter Buchung
alter table public.reviews add constraint reviews_need_booking check (booking_id is not null) not valid;

-- ───────────── Dashboard: Blacklist, Sicherheit, Empfehlung ─────────────
create table public.client_warnings (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.provider_profiles on delete cascade,
  client_id uuid not null references public.accounts on delete cascade,
  reason text not null,
  details text not null check (char_length(details) between 20 and 500),
  status text not null default 'in_pruefung' check (status in ('in_pruefung', 'freigegeben', 'abgelehnt', 'widersprochen')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 months'
);
create table public.trusted_contacts (
  provider_id uuid primary key references public.provider_profiles on delete cascade,
  name text not null,
  phone text not null
);
create table public.safety_checkins (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  place text not null,
  due_at timestamptz not null,
  status text not null default 'aktiv' check (status in ('aktiv', 'sicher', 'alarm')),
  created_at timestamptz not null default now()
);
create table public.referrals (
  referrer_id uuid references public.accounts on delete cascade,
  referred_id uuid references public.accounts on delete cascade,
  created_at timestamptz not null default now(),
  commission_until timestamptz not null default now() + interval '12 months',
  primary key (referred_id)
);
-- Auszahlung erst nach bestandenem ID-Check
create or replace function public.can_payout(p_provider uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from verifications where account_id = p_provider and state = 'approved');
$$;

-- ───────────── Kunden: Plus ─────────────
-- Treue-Level wird aus wallet_ledger berechnet (Ausgaben): Bronze 0 / Silber 1000 / Gold 5000 Tokens
create view public.loyalty_levels as
  select account_id, -sum(tokens) filter (where tokens < 0) as spent,
    case when -sum(tokens) filter (where tokens < 0) >= 5000 then 'gold'
         when -sum(tokens) filter (where tokens < 0) >= 1000 then 'silber' else 'bronze' end as level
  from public.wallet_ledger group by account_id;

-- ───────────── RLS ─────────────
alter table public.tip_menu_items enable row level security;
alter table public.tip_goals enable row level security;
alter table public.tips enable row level security;
alter table public.schedule_slots enable row level security;
alter table public.tickets enable row level security;
alter table public.slot_reminders enable row level security;
alter table public.wheel_actions enable row level security;
alter table public.toy_connections enable row level security;
alter table public.model_votes enable row level security;
alter table public.posts enable row level security;
alter table public.poll_votes enable row level security;
alter table public.post_likes enable row level security;
alter table public.subscription_offers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.gifts enable row level security;
alter table public.tours enable row level security;
alter table public.duo_links enable row level security;
alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
alter table public.client_profiles enable row level security;
alter table public.recently_viewed enable row level security;
alter table public.client_warnings enable row level security;
alter table public.trusted_contacts enable row level security;
alter table public.safety_checkins enable row level security;
alter table public.referrals enable row level security;

-- Öffentlich lesbar für altersgeprüfte Mitglieder, schreibbar nur durch die Anbieter:in
create policy "read" on public.tip_menu_items for select using (is_age_verified());
create policy "own" on public.tip_menu_items for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "read" on public.tip_goals for select using (is_age_verified());
create policy "own" on public.tip_goals for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "read" on public.schedule_slots for select using (is_age_verified());
create policy "own" on public.schedule_slots for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "read" on public.wheel_actions for select using (is_age_verified());
create policy "own" on public.wheel_actions for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "own" on public.toy_connections for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "read" on public.wishlist_items for select using (is_age_verified());
create policy "own" on public.wishlist_items for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "read" on public.tours for select using (is_age_verified());
create policy "own" on public.tours for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "read" on public.subscription_offers for select using (is_age_verified());
create policy "own" on public.subscription_offers for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "read confirmed duos" on public.duo_links for select using (a_confirmed and b_confirmed or auth.uid() in (a_id, b_id));
create policy "own duo" on public.duo_links for all using (auth.uid() in (a_id, b_id)) with check (auth.uid() in (a_id, b_id));
create policy "read verified agencies" on public.agencies for select using (business_verified or owner_id = auth.uid() or is_staff());
create policy "own agency" on public.agencies for all using (owner_id = auth.uid()) with check (owner_id = auth.uid() and business_verified = false);
create policy "read members" on public.agency_members for select using (provider_confirmed or provider_id = auth.uid());
create policy "provider confirms" on public.agency_members for update using (provider_id = auth.uid());
create policy "provider leaves" on public.agency_members for delete using (provider_id = auth.uid());

-- Beiträge: Sichtbarkeit nach Abo
create policy "read posts" on public.posts for select using (
  provider_id = auth.uid() or (is_age_verified() and (visibility = 'public' or exists (
    select 1 from subscriptions s where s.account_id = auth.uid() and s.provider_id = posts.provider_id and s.until > now()))));
create policy "own posts" on public.posts for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "vote once" on public.poll_votes for insert with check (account_id = auth.uid());
create policy "own votes" on public.poll_votes for select using (account_id = auth.uid());
create policy "own likes" on public.post_likes for all using (account_id = auth.uid()) with check (account_id = auth.uid());

-- Zahlungsrelevante Tabellen nur über RPC (spend_tokens) schreibbar; lesen nur Beteiligte
create policy "tips parties" on public.tips for select using (auth.uid() in (from_id, provider_id));
create policy "tickets own" on public.tickets for select using (account_id = auth.uid());
create policy "reminders own" on public.slot_reminders for all using (account_id = auth.uid()) with check (account_id = auth.uid());
create policy "subs parties" on public.subscriptions for select using (auth.uid() in (account_id, provider_id));
create policy "gifts own" on public.gifts for select using (from_id = auth.uid());
create policy "vote own" on public.model_votes for insert with check (voter_id = auth.uid() and month = to_char(now(), 'YYYY-MM'));
create policy "vote read own" on public.model_votes for select using (voter_id = auth.uid() or is_staff());

-- Kundenprofil: sichtbar für Anbieter:innen, mit denen eine Anfrage/Konversation besteht
create policy "client own" on public.client_profiles for all using (account_id = auth.uid()) with check (account_id = auth.uid());
create policy "client visible to providers" on public.client_profiles for select using (
  exists (select 1 from bookings b where b.client_id = client_profiles.account_id and b.provider_id = auth.uid())
  or exists (select 1 from conversations c where c.client_id = client_profiles.account_id and c.provider_id = auth.uid()));
create policy "recent own" on public.recently_viewed for all using (account_id = auth.uid()) with check (account_id = auth.uid());

-- Blacklist: nur verifizierte Anbieter:innen sehen freigegebene, nicht abgelaufene Einträge
create policy "warnings verified read" on public.client_warnings for select using (
  (status = 'freigegeben' and expires_at > now() and exists (select 1 from provider_profiles p where p.account_id = auth.uid() and p.verified))
  or reporter_id = auth.uid() or is_staff());
create policy "warnings create" on public.client_warnings for insert with check (
  reporter_id = auth.uid() and status = 'in_pruefung'
  and exists (select 1 from provider_profiles p where p.account_id = auth.uid() and p.verified));
create policy "warnings staff" on public.client_warnings for update using (is_staff());

create policy "trusted own" on public.trusted_contacts for all using (provider_id = auth.uid()) with check (provider_id = auth.uid());
create policy "checkins own" on public.safety_checkins for all using (provider_id = auth.uid() or is_staff()) with check (provider_id = auth.uid());
create policy "referrals own" on public.referrals for select using (referrer_id = auth.uid());

-- pg_cron: Check-ins ohne Rückmeldung → Alarm (SMS an Vertrauensperson via Edge Function)
create or replace function public.sweep_safety_checkins() returns void language sql security definer set search_path = public as $$
  update safety_checkins set status = 'alarm' where status = 'aktiv' and due_at + interval '15 minutes' < now();
$$;
