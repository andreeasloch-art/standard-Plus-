-- Harem24 – Vertrauen, Verfügbarkeit, Schutz & Wachstum
-- „Jetzt verfügbar“, Arbeitszeiten, Foto-Echtheit, Geo-Blocking, Wortfilter, Paare,
-- gespeicherte Suchen, Ausgabenlimit (serverseitig in spend_tokens), Abo-Aktionen, Kampagnen-Links.

alter type gender add value if not exists 'paar';

-- ───────────── Anbieterprofil: neue Felder ─────────────
alter table public.provider_profiles
  add column if not exists available_now_until timestamptz,
  add column if not exists working_hours jsonb not null default '[]',       -- [{day:0-6, from:"18:00", to:"02:00"}]
  add column if not exists photos_verified_at timestamptz,                  -- nur Moderation (Trigger unten)
  add column if not exists photo_check_submitted_at timestamptz,
  add column if not exists geo_block_countries text[] not null default '{}', -- ISO-Codes, z. B. {AT}
  add column if not exists geo_block_cities text[] not null default '{}',
  add column if not exists banned_words text[] not null default '{}',
  add column if not exists blur_face boolean not null default false,
  add column if not exists record_live boolean not null default true,
  add column if not exists traits text[] not null default '{}';

-- „Jetzt verfügbar“ höchstens 12 Stunden im Voraus – läuft immer automatisch ab
alter table public.provider_profiles drop constraint if exists available_now_max;
alter table public.provider_profiles add constraint available_now_max
  check (available_now_until is null or available_now_until <= now() + interval '12 hours') not valid;

-- Foto-Prüfdatum setzt nur die Moderation (ergänzt den Schutz aus 0005)
create or replace function public.guard_provider_profiles() returns trigger
language plpgsql as $$
begin
  if public.acting_as_user() then
    if tg_op = 'INSERT' then
      new.verified := false;
      new.vip := false;
      new.top_listing_until := null;
      new.photos_verified_at := null;
    else
      new.account_id := old.account_id;
      new.verified := old.verified;
      new.vip := old.vip;
      new.top_listing_until := old.top_listing_until;
      new.photos_verified_at := old.photos_verified_at;
    end if;
  end if;
  return new;
end $$;

-- ───────────── Geo-Blocking ─────────────
-- Land der Besucher:in aus dem Header des CDN (Cloudflare setzt cf-ipcountry selbst; Clients können ihn nicht
-- überschreiben). Stadt-Sperren werden zusätzlich in der Server-Route mit IP-Geolokalisierung durchgesetzt.
create or replace function public.viewer_country() returns text
language sql stable as $$
  select upper(nullif(coalesce(current_setting('request.headers', true), '{}')::json->>'cf-ipcountry', ''));
$$;

drop policy if exists "published profiles visible to verified adults" on public.provider_profiles;
create policy "published profiles visible to verified adults" on public.provider_profiles for select
  using ((published and verified and is_age_verified()
          and not exists (select 1 from blocks where blocker_id = account_id and blocked_id = auth.uid())
          and not (coalesce(viewer_country(), '--') = any (geo_block_countries)))
         or account_id = auth.uid() or is_staff());

-- ───────────── Gespeicherte Suchen ─────────────
create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  filters jsonb not null,
  notify boolean not null default true,
  seen_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.saved_searches enable row level security;
create policy "saved searches own" on public.saved_searches for all using (account_id = auth.uid()) with check (account_id = auth.uid());

-- ───────────── Ausgabenlimit (Schutz vor Impulskäufen) ─────────────
create table if not exists public.spend_limits (
  account_id uuid primary key references public.accounts on delete cascade,
  monthly_tokens int check (monthly_tokens is null or monthly_tokens > 0),
  pending_tokens int,
  pending_clear boolean not null default false,
  pending_effective_at timestamptz
);
alter table public.spend_limits enable row level security;
create policy "spend limit read own" on public.spend_limits for select using (account_id = auth.uid());
revoke insert, update, delete on public.spend_limits from anon, authenticated;

-- Senken oder erstmals setzen: sofort. Erhöhen oder aufheben: erst nach 24 Stunden.
create or replace function public.set_spend_limit(p_tokens int) returns void
language plpgsql security definer set search_path = public as $$
declare cur int;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select monthly_tokens into cur from spend_limits where account_id = auth.uid();
  if cur is null or (p_tokens is not null and p_tokens > 0 and p_tokens <= cur) then
    insert into spend_limits (account_id, monthly_tokens) values (auth.uid(), nullif(p_tokens, 0))
      on conflict (account_id) do update set monthly_tokens = excluded.monthly_tokens, pending_tokens = null, pending_clear = false, pending_effective_at = null;
  else
    update spend_limits set pending_tokens = nullif(p_tokens, 0), pending_clear = (p_tokens is null or p_tokens <= 0),
      pending_effective_at = now() + interval '24 hours' where account_id = auth.uid();
  end if;
end $$;

-- spend_tokens mit Monatslimit (ersetzt die Version aus 0001)
create or replace function public.spend_tokens(p_tokens int, p_kind ledger_kind, p_provider uuid, p_ref text, p_commission numeric default 0.30)
returns int language plpgsql security definer set search_path = public as $$
declare bal int; lim spend_limits; spent int;
begin
  if p_tokens <= 0 then raise exception 'invalid amount'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  -- fällige Erhöhung/Aufhebung des Limits übernehmen
  update spend_limits set monthly_tokens = case when pending_clear then null else pending_tokens end,
    pending_tokens = null, pending_clear = false, pending_effective_at = null
    where account_id = auth.uid() and pending_effective_at is not null and pending_effective_at <= now();
  select * into lim from spend_limits where account_id = auth.uid();
  if lim.monthly_tokens is not null then
    select coalesce(-sum(tokens), 0) into spent from wallet_ledger
      where account_id = auth.uid() and tokens < 0 and created_at >= date_trunc('month', now());
    if spent + p_tokens > lim.monthly_tokens then raise exception 'spend_limit'; end if;
  end if;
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

-- ───────────── Abo-Aktionen ─────────────
create table if not exists public.subscription_promos (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  audience text not null check (audience in ('neu', 'rueckkehr', 'alle')),
  percent int not null check (percent between 5 and 80),
  until timestamptz not null check (until <= created_at + interval '60 days'),
  max_uses int check (max_uses is null or max_uses > 0),
  used int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.subscription_promos enable row level security;
create policy "promos read" on public.subscription_promos for select using (is_age_verified() or provider_id = auth.uid());
create policy "promos create" on public.subscription_promos for insert with check (provider_id = auth.uid() and used = 0);
create policy "promos delete" on public.subscription_promos for delete using (provider_id = auth.uid());
revoke update on public.subscription_promos from anon, authenticated;

-- ───────────── Kampagnen-Links ─────────────
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  code text not null unique check (code ~ '^[a-z0-9-]{3,24}$'),
  clicks int not null default 0,
  signups int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.campaigns enable row level security;
create policy "campaigns read own" on public.campaigns for select using (provider_id = auth.uid());
create policy "campaigns create" on public.campaigns for insert with check (provider_id = auth.uid() and clicks = 0 and signups = 0);
create policy "campaigns delete" on public.campaigns for delete using (provider_id = auth.uid());
revoke update on public.campaigns from anon, authenticated;

-- Zählen nur über diese Funktion (anonym erlaubt, aber pro Aufruf genau +1; Missbrauch bremst das Rate-Limit der API)
create or replace function public.track_campaign(p_code text, p_kind text) returns void
language sql security definer set search_path = public as $$
  update campaigns set clicks = clicks + (p_kind = 'click')::int, signups = signups + (p_kind = 'signup')::int
  where code = p_code and p_kind in ('click', 'signup');
$$;
