-- Harem24 – Sicherheit & Datenschutz
-- Registrierung → Konto, Moderation nur mit Zwei-Faktor, Sicherheitsprotokoll,
-- Gutschrift nur per Webhook, Datenauskunft (Art. 15/20 DSGVO) und Löschung (Art. 17).

-- ───────────── Konto beim Registrieren anlegen ─────────────
-- Metadaten aus dem Client sind NICHT vertrauenswürdig: nur Whitelist-Felder übernehmen,
-- Rollen auf kunde/anbieter begrenzen. Staff-Rechte gibt es nie über die Registrierung.
alter table public.accounts add column if not exists deleted_at timestamptz;
alter table public.accounts add column if not exists privacy jsonb not null default
  '{"hideOnline": false, "hideLastSeen": true, "hideFromSearchEngines": true}';

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}');
begin
  insert into accounts (id, username, is_client, is_provider, gender, birthdate, city)
  values (
    new.id,
    m->>'username',
    coalesce((m->'roles') ? 'kunde', true),
    coalesce((m->'roles') ? 'anbieter', false),
    case when m->>'gender' in ('frau', 'mann', 'divers', 'paar') then (m->>'gender')::gender end,
    (m->>'birthdate')::date,          -- Check-Constraint: mindestens 18 Jahre
    left(m->>'city', 80)
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── Moderation nur mit Zwei-Faktor (aal2) ─────────────
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where account_id = auth.uid())
     and coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2';
$$;

-- Wartungsfunktionen nur für Cron/Service-Role
revoke execute on function public.sweep_bookings() from public, anon, authenticated;
revoke execute on function public.sweep_safety_checkins() from public, anon, authenticated;

-- ───────────── Sicherheitsprotokoll ─────────────
create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  account_id uuid not null references public.accounts on delete cascade,
  kind text not null check (kind in ('login', 'login_failed', 'logout', 'logout_all', 'password_changed',
    'mfa_enabled', 'mfa_disabled', 'recovery_used', 'data_export', 'email_changed')),
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists security_events_account on public.security_events (account_id, created_at desc);
alter table public.security_events enable row level security;
create policy "security events own" on public.security_events for select using (account_id = auth.uid() or is_staff());

create or replace function public.log_security_event(p_kind text, p_user_agent text default null) returns void
language sql security definer set search_path = public as $$
  insert into security_events (account_id, kind, user_agent)
  select auth.uid(), p_kind, left(p_user_agent, 200) where auth.uid() is not null;
$$;

-- ───────────── Tokens gutschreiben (nur Webhook, Service-Role) ─────────────
create or replace function public.credit_order(p_order uuid, p_external_id text, p_provider text) returns void
language plpgsql security definer set search_path = public as $$
declare o token_orders;
begin
  select * into o from token_orders where id = p_order for update;
  if not found then raise exception 'order_not_found'; end if;
  if o.provider <> p_provider then raise exception 'provider_mismatch'; end if;
  if o.status = 'paid' then return; end if;                -- idempotent: doppelte Zustellung
  update token_orders set status = 'paid', external_id = p_external_id where id = p_order;
  insert into wallet_ledger (account_id, kind, tokens, ref) values (o.account_id, 'topup', o.tokens, 'order:' || o.id);
end $$;
revoke execute on function public.credit_order(uuid, text, text) from public, anon, authenticated;

-- ───────────── Datenauskunft (Art. 15 / 20 DSGVO) ─────────────
create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'exportiert', now(),
    'konto', (select to_jsonb(a) from accounts a where a.id = auth.uid()),
    'anbieterprofil', (select to_jsonb(p) from provider_profiles p where p.account_id = auth.uid()),
    'kundenprofil', (select to_jsonb(c) from client_profiles c where c.account_id = auth.uid()),
    'likes', (select coalesce(jsonb_agg(l), '[]') from likes l where l.liker_id = auth.uid()),
    'blockiert', (select coalesce(jsonb_agg(b), '[]') from blocks b where b.blocker_id = auth.uid()),
    'meldungen', (select coalesce(jsonb_agg(r), '[]') from reports r where r.reporter_id = auth.uid()),
    'nachrichten', (select coalesce(jsonb_agg(m order by m.created_at), '[]') from messages m where m.sender_id = auth.uid()),
    'buchungen', (select coalesce(jsonb_agg(b), '[]') from bookings b where b.client_id = auth.uid() or b.provider_id = auth.uid()),
    'bewertungen', (select coalesce(jsonb_agg(r), '[]') from reviews r where r.author_id = auth.uid()),
    'abos', (select coalesce(jsonb_agg(s), '[]') from subscriptions s where s.account_id = auth.uid()),
    'trinkgelder', (select coalesce(jsonb_agg(t), '[]') from tips t where t.from_id = auth.uid()),
    'wallet', (select coalesce(jsonb_agg(w order by w.created_at), '[]') from wallet_ledger w where w.account_id = auth.uid()),
    'bestellungen', (select coalesce(jsonb_agg(o), '[]') from token_orders o where o.account_id = auth.uid()),
    'zuletzt_angesehen', (select coalesce(jsonb_agg(v), '[]') from recently_viewed v where v.account_id = auth.uid()),
    'sicherheitsprotokoll', (select coalesce(jsonb_agg(e order by e.created_at desc), '[]') from security_events e where e.account_id = auth.uid())
  ) where auth.uid() is not null;
$$;

-- ───────────── Konto löschen (Art. 17 DSGVO) ─────────────
-- Buchungs- und Zahlungsbelege müssen nach § 147 AO / § 257 HGB bis zu 10 Jahre bleiben
-- (on delete restrict). Deshalb: persönliche Daten löschen, Konto anonymisieren, Login sperren.
-- KYC-Dokumente löscht ein separater Job nach Ablauf der Aufbewahrungsfrist aus dem Storage.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_authenticated'; end if;
  insert into security_events (account_id, kind) values (me, 'logout_all');
  delete from likes where liker_id = me or liked_id = me;
  delete from blocks where blocker_id = me;
  delete from recently_viewed where account_id = me;
  delete from client_profiles where account_id = me;
  delete from subscriptions where account_id = me;
  delete from messages where sender_id = me;
  delete from media where account_id = me;
  update provider_profiles set published = false where account_id = me;
  update reports set reporter_id = null where reporter_id = me;
  update accounts set
    username = 'geloescht_' || substr(replace(me::text, '-', ''), 1, 10),
    city = null, gender = null, incognito = true, deleted_at = now()
  where id = me;
  update auth.users set
    email = me::text || '@deleted.invalid', phone = null, encrypted_password = '',
    raw_user_meta_data = '{}', banned_until = 'infinity'
  where id = me;
  delete from auth.sessions where user_id = me;
  delete from auth.mfa_factors where user_id = me;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- Gelöschte Konten nirgends mehr anzeigen
create or replace view public.active_accounts as select * from public.accounts where deleted_at is null;
