-- Harem24 – Schutz privilegierter Felder (Befund aus dem Sicherheitstest)
--
-- Problem: Supabase vergibt an `authenticated` Tabellenrechte (GRANT ALL). Ein spaltenweises
-- `revoke update (spalte)` wirkt dann NICHT – Nutzer:innen konnten sich selbst als altersverifiziert,
-- Premium, verifizierte Anbieter:in, VIP oder Top-Platzierung markieren.
-- Lösung: Trigger, die diese Felder bei Änderungen durch Nutzer:innen immer zurücksetzen –
-- unabhängig von Grants. Server-Funktionen (security definer) und Service-Role sind nicht betroffen.

create or replace function public.acting_as_user() returns boolean
language sql stable as $$ select current_user in ('authenticated', 'anon') $$;

-- ───────────── Konten ─────────────
create or replace function public.guard_accounts() returns trigger
language plpgsql as $$
begin
  if public.acting_as_user() then
    new.id := old.id;
    new.birthdate := old.birthdate;                       -- nach Altersprüfung unveränderlich
    new.age_verified_at := old.age_verified_at;           -- nur AVS-Webhook
    new.age_verification_provider := old.age_verification_provider;
    new.premium_until := old.premium_until;               -- nur nach Zahlung
    new.deleted_at := old.deleted_at;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
drop trigger if exists guard_accounts on public.accounts;
create trigger guard_accounts before update on public.accounts for each row execute function public.guard_accounts();

-- ───────────── Anbieterprofile ─────────────
create or replace function public.guard_provider_profiles() returns trigger
language plpgsql as $$
begin
  if public.acting_as_user() then
    if tg_op = 'INSERT' then
      new.verified := false;
      new.vip := false;
      new.top_listing_until := null;
    else
      new.account_id := old.account_id;
      new.verified := old.verified;                       -- nur nach Prüfung durch Moderation
      new.vip := old.vip;
      new.top_listing_until := old.top_listing_until;     -- nur über bezahlten Boost
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_provider_profiles on public.provider_profiles;
create trigger guard_provider_profiles before insert or update on public.provider_profiles
  for each row execute function public.guard_provider_profiles();

-- ───────────── Bewertungen nur nach abgeschlossener Buchung ─────────────
drop policy if exists "reviews write" on public.reviews;
-- genau die angegebene Buchung muss der Person gehören, zur Anbieter:in passen und abgeschlossen sein
create policy "reviews after completed booking" on public.reviews for insert with check (
  author_id = auth.uid() and exists (
    select 1 from bookings b where b.id = reviews.booking_id and b.client_id = auth.uid()
      and b.provider_id = reviews.provider_id and b.status = 'completed'));

create or replace function public.guard_reviews() returns trigger
language plpgsql as $$
begin
  if public.acting_as_user() then
    new.verified_booking := exists (select 1 from bookings b where b.id = new.booking_id and b.client_id = new.author_id
      and b.provider_id = new.provider_id and b.status = 'completed');
    new.created_at := now();
  end if;
  return new;
end $$;
drop trigger if exists guard_reviews on public.reviews;
create trigger guard_reviews before insert on public.reviews for each row execute function public.guard_reviews();

-- ───────────── Meldungen & Warnliste: Status setzt nur die Moderation ─────────────
create or replace function public.guard_reports() returns trigger
language plpgsql as $$
begin
  if public.acting_as_user() then
    new.status := 'open';
    new.created_at := now();
  end if;
  return new;
end $$;
drop trigger if exists guard_reports on public.reports;
create trigger guard_reports before insert on public.reports for each row execute function public.guard_reports();

create or replace function public.guard_client_warnings() returns trigger
language plpgsql as $$
begin
  if public.acting_as_user() then
    new.status := 'in_pruefung';
    new.created_at := now();
    new.expires_at := now() + interval '12 months';
  end if;
  return new;
end $$;
drop trigger if exists guard_client_warnings on public.client_warnings;
create trigger guard_client_warnings before insert on public.client_warnings for each row execute function public.guard_client_warnings();

-- ───────────── Buchung nur mit echter Anzahlungs-Freigabe ─────────────
-- Vorher konnte der Client selbst „deposit_state = authorized“ einreichen, ohne zu zahlen.
-- Jetzt trägt der Server (Service-Role) nach erfolgreicher Pre-Auth beim Zahlungsanbieter eine
-- Freigabe ein; die Buchung muss genau diese Freigabe (Person, Anbieter:in, Betrag) einlösen.
create table if not exists public.deposit_authorizations (
  id text primary key,                                   -- Autorisierungs-ID des Zahlungsanbieters
  account_id uuid not null references public.accounts on delete restrict,
  provider_id uuid not null references public.provider_profiles on delete restrict,
  eur numeric(10,2) not null check (eur > 0),
  used_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.deposit_authorizations enable row level security;
create policy "deposit auth own read" on public.deposit_authorizations for select using (account_id = auth.uid());
revoke insert, update, delete on public.deposit_authorizations from anon, authenticated;

alter table public.bookings add column if not exists deposit_authorization text unique references public.deposit_authorizations;

drop policy if exists "bookings client create" on public.bookings;
create policy "bookings client create" on public.bookings for insert with check (
  client_id = auth.uid() and is_age_verified() and status = 'requested' and deposit_state = 'authorized'
  and not exists (select 1 from provider_client_blocks x where x.provider_id = bookings.provider_id and x.client_id = auth.uid())
  and exists (select 1 from provider_profiles p where p.account_id = bookings.provider_id and p.verified and p.published)
  and exists (select 1 from provider_prices pp where pp.account_id = bookings.provider_id and pp.offer = bookings.offer
              and pp.unit = bookings.unit and pp.eur = bookings.unit_price_eur)
  and exists (select 1 from deposit_authorizations d where d.id = bookings.deposit_authorization
              and d.account_id = auth.uid() and d.provider_id = bookings.provider_id
              and d.eur = bookings.deposit_eur and d.used_at is null)
);

create or replace function public.consume_deposit_authorization() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update deposit_authorizations set used_at = now() where id = new.deposit_authorization and used_at is null;
  if not found then raise exception 'deposit_authorization_invalid'; end if;
  return new;
end $$;
drop trigger if exists consume_deposit_authorization on public.bookings;
create trigger consume_deposit_authorization after insert on public.bookings
  for each row execute function public.consume_deposit_authorization();
