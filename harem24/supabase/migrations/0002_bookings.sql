-- Harem24 – Ausbaustufe 2: Escort-Buchung mit Anzahlung (Treuhand)

create type booking_status as enum ('requested', 'accepted', 'declined', 'expired', 'withdrawn', 'cancelled_client', 'cancelled_provider', 'completed');
create type deposit_state as enum ('authorized', 'captured', 'released', 'refunded', 'paid_out', 'forfeited');
create type location_type as enum ('incall', 'hotel', 'privat', 'restaurant', 'reiseziel');

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles on delete restrict,
  client_id uuid not null references public.accounts on delete restrict,
  offer offer_type not null,
  unit price_unit not null,
  quantity int not null check (quantity between 1 and 14),
  unit_price_eur numeric(10,2) not null,                -- Preis-Snapshot zum Anfragezeitpunkt
  price_eur numeric(10,2) not null,
  deposit_eur numeric(10,2) not null check (deposit_eur > 0 and deposit_eur <= price_eur),
  commission_rate numeric(4,3) not null default 0.20,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  location_type location_type not null,
  location_text text not null check (char_length(location_text) between 2 and 120),
  message text not null check (char_length(message) between 20 and 1000),
  status booking_status not null default 'requested',
  deposit_state deposit_state not null default 'authorized',
  respond_by timestamptz not null default now() + interval '24 hours',
  decided_at timestamptz,
  decline_reason text,
  cancel_reason text,
  refund_eur numeric(10,2),
  provider_check_in timestamptz,
  provider_check_out timestamptz,
  created_at timestamptz not null default now(),
  check (starts_at > created_at + interval '2 hours')
);
create index on public.bookings (provider_id, starts_at);
create index on public.bookings (client_id, starts_at);
create index on public.bookings (status, respond_by) where status = 'requested';

-- Keine Doppelbuchung bestätigter Termine je Anbieter:in
create extension if not exists btree_gist;
alter table public.bookings add constraint no_overlapping_accepted
  exclude using gist (provider_id with =, tstzrange(starts_at, ends_at) with &&) where (status = 'accepted');

-- Zahlungsvorgänge der Anzahlung (Autorisierung, Einzug, Void, Erstattung, Auszahlung)
create table public.booking_payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete restrict,
  provider text not null check (provider in ('ccbill', 'segpay', 'verotel')),
  kind text not null check (kind in ('authorize', 'capture', 'void', 'refund', 'payout')),
  eur numeric(10,2) not null,
  external_id text unique,
  created_at timestamptz not null default now()
);

create table public.provider_client_blocks (
  provider_id uuid references public.provider_profiles on delete cascade,
  client_id uuid references public.accounts on delete cascade,
  created_at timestamptz not null default now(),
  primary key (provider_id, client_id)
);

create table public.safety_alerts (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings on delete set null,
  provider_id uuid not null references public.provider_profiles on delete cascade,
  kind text not null check (kind in ('sos', 'missed_checkout')),
  handled_by uuid references public.accounts,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);

-- Bewertungen nur nach abgeschlossener Buchung als "verifiziert"
alter table public.reviews add column booking_id uuid unique references public.bookings;

-- ───────────── Zustandsübergänge (nur via RPC, nie direkt) ─────────────
create or replace function public.booking_transition(p_id uuid, p_action text, p_reason text default null)
returns booking_status language plpgsql security definer set search_path = public as $$
declare b bookings; hours_left numeric;
begin
  select * into b from bookings where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  hours_left := extract(epoch from (b.starts_at - now())) / 3600;

  if p_action = 'accept' and auth.uid() = b.provider_id and b.status = 'requested' and now() < b.respond_by then
    update bookings set status = 'accepted', deposit_state = 'captured', decided_at = now() where id = p_id;
  elsif p_action = 'decline' and auth.uid() = b.provider_id and b.status = 'requested' then
    update bookings set status = 'declined', deposit_state = 'released', refund_eur = deposit_eur, decline_reason = p_reason, decided_at = now() where id = p_id;
  elsif p_action = 'withdraw' and auth.uid() = b.client_id and b.status = 'requested' then
    update bookings set status = 'withdrawn', deposit_state = 'released', refund_eur = deposit_eur, decided_at = now() where id = p_id;
  elsif p_action = 'cancel' and auth.uid() = b.client_id and b.status = 'accepted' and hours_left > 0 then
    update bookings set status = 'cancelled_client', cancel_reason = p_reason, decided_at = now(),
      deposit_state = case when hours_left >= 48 then 'refunded'::deposit_state else 'forfeited'::deposit_state end,
      refund_eur = case when hours_left >= 48 then deposit_eur else 0 end
    where id = p_id;
  elsif p_action = 'cancel' and auth.uid() = b.provider_id and b.status = 'accepted' then
    update bookings set status = 'cancelled_provider', deposit_state = 'refunded', refund_eur = deposit_eur, cancel_reason = p_reason, decided_at = now() where id = p_id;
  elsif p_action = 'complete' and auth.uid() = b.client_id and b.status = 'accepted' and now() >= b.starts_at then
    update bookings set status = 'completed', deposit_state = 'paid_out' where id = p_id;
  else
    raise exception 'transition_not_allowed';
  end if;
  -- Zahlungsaktionen (capture/void/refund/payout) führt ein Worker über booking_payments aus.
  select status into b.status from bookings where id = p_id;
  return b.status;
end $$;

-- Cron (pg_cron, alle 5 Min.): Fristablauf & automatischer Abschluss 24 h nach Ende
create or replace function public.sweep_bookings() returns void language sql security definer set search_path = public as $$
  update bookings set status = 'expired', deposit_state = 'released', refund_eur = deposit_eur
    where status = 'requested' and respond_by < now();
  update bookings set status = 'completed', deposit_state = 'paid_out'
    where status = 'accepted' and ends_at + interval '24 hours' < now();
  insert into safety_alerts (booking_id, provider_id, kind)
    select id, provider_id, 'missed_checkout' from bookings b
    where status = 'accepted' and provider_check_in is not null and provider_check_out is null
      and ends_at + interval '30 minutes' < now()
      and not exists (select 1 from safety_alerts s where s.booking_id = b.id and s.kind = 'missed_checkout');
$$;

-- ───────────── RLS ─────────────
alter table public.bookings enable row level security;
alter table public.booking_payments enable row level security;
alter table public.provider_client_blocks enable row level security;
alter table public.safety_alerts enable row level security;

create policy "bookings parties read" on public.bookings for select
  using (auth.uid() in (client_id, provider_id) or is_staff());
create policy "bookings client create" on public.bookings for insert with check (
  client_id = auth.uid() and is_age_verified() and status = 'requested' and deposit_state = 'authorized'
  and not exists (select 1 from provider_client_blocks x where x.provider_id = bookings.provider_id and x.client_id = auth.uid())
  and exists (select 1 from provider_profiles p where p.account_id = bookings.provider_id and p.verified and p.published)
  -- Preis muss dem aktuellen Preis der Anbieterin entsprechen
  and exists (select 1 from provider_prices pp where pp.account_id = bookings.provider_id and pp.offer = bookings.offer
              and pp.unit = bookings.unit and pp.eur = bookings.unit_price_eur)
);
-- Check-in/out durch Anbieter:in; alle anderen Änderungen nur über booking_transition()
create policy "bookings provider safety" on public.bookings for update using (provider_id = auth.uid()) with check (provider_id = auth.uid());
revoke update on public.bookings from authenticated;
grant update (provider_check_in, provider_check_out) on public.bookings to authenticated;

create policy "booking payments parties" on public.booking_payments for select using (
  exists (select 1 from bookings b where b.id = booking_id and auth.uid() in (b.client_id, b.provider_id)) or is_staff());

create policy "client blocks own" on public.provider_client_blocks for all
  using (provider_id = auth.uid()) with check (provider_id = auth.uid());

create policy "sos create" on public.safety_alerts for insert with check (provider_id = auth.uid() and kind = 'sos');
create policy "alerts read" on public.safety_alerts for select using (provider_id = auth.uid() or is_staff());

alter publication supabase_realtime add table public.bookings;
