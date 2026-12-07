-- Harem24 – Datenschutz vollständig: Auskunft und Löschung decken alle Tabellen ab, Löschfristen per Funktion.

-- ───────────── Datenauskunft (Art. 15 / 20) – inkl. aller neuen Tabellen ─────────────
create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'exportiert', now(),
    'konto', (select to_jsonb(a) from accounts a where a.id = auth.uid()),
    'anbieterprofil', (select to_jsonb(p) - 'photo_check_submitted_at' from provider_profiles p where p.account_id = auth.uid()),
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
    'gespeicherte_suchen', (select coalesce(jsonb_agg(x), '[]') from saved_searches x where x.account_id = auth.uid()),
    'ausgabenlimit', (select to_jsonb(x) from spend_limits x where x.account_id = auth.uid()),
    'anzahlungs_freigaben', (select coalesce(jsonb_agg(x), '[]') from deposit_authorizations x where x.account_id = auth.uid()),
    'abo_aktionen', (select coalesce(jsonb_agg(x), '[]') from subscription_promos x where x.provider_id = auth.uid()),
    'kampagnen', (select coalesce(jsonb_agg(x), '[]') from campaigns x where x.provider_id = auth.uid()),
    'notfallkontakt', (select to_jsonb(x) from trusted_contacts x where x.provider_id = auth.uid()),
    'sicherheits_checkins', (select coalesce(jsonb_agg(x), '[]') from safety_checkins x where x.provider_id = auth.uid()),
    'eigene_warnlisten_eintraege', (select coalesce(jsonb_agg(x), '[]') from client_warnings x where x.reporter_id = auth.uid()),
    -- Einträge ÜBER die Person: nur Grund und Status, nicht wer gemeldet hat (Schutz der Anbieterin)
    'warnlisten_eintraege_ueber_mich', (select coalesce(jsonb_agg(jsonb_build_object('grund', x.reason, 'status', x.status, 'erstellt', x.created_at, 'laeuft_ab', x.expires_at)), '[]') from client_warnings x where x.client_id = auth.uid()),
    'sicherheitsprotokoll', (select coalesce(jsonb_agg(e order by e.created_at desc), '[]') from security_events e where e.account_id = auth.uid())
  ) where auth.uid() is not null;
$$;

-- ───────────── Löschung (Art. 17) – inkl. aller neuen Tabellen ─────────────
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_authenticated'; end if;
  delete from likes where liker_id = me or liked_id = me;
  delete from blocks where blocker_id = me;
  delete from recently_viewed where account_id = me;
  delete from client_profiles where account_id = me;
  delete from subscriptions where account_id = me;
  delete from messages where sender_id = me;
  delete from media where account_id = me;
  delete from saved_searches where account_id = me;
  delete from spend_limits where account_id = me;
  delete from subscription_promos where provider_id = me;
  delete from campaigns where provider_id = me;
  delete from trusted_contacts where provider_id = me;      -- Daten Dritter (Notfallkontakt)
  delete from safety_checkins where provider_id = me;
  delete from client_warnings where reporter_id = me;
  -- Warnlisten-Einträge ÜBER die Person bleiben bis zum Ablauf (max. 12 Monate) zum Schutz der Anbieter:innen
  -- (Art. 17 Abs. 3 lit. e DSGVO); sie sind nur für verifizierte Anbieter:innen sichtbar.
  delete from security_events where account_id = me;
  update provider_profiles set published = false, available_now_until = null, working_hours = '[]', banned_words = '{}',
    geo_block_cities = '{}', geo_block_countries = '{}', photo_check_submitted_at = null, traits = '{}',
    emergency_contact_name = null, emergency_contact_phone = null, location = null, headline = null, about = null where account_id = me;
  update reports set reporter_id = null where reporter_id = me;
  update accounts set
    username = 'geloescht_' || substr(replace(me::text, '-', ''), 1, 10),
    city = null, gender = null, incognito = true, deleted_at = now(), privacy = '{}'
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

-- ───────────── Löschfristen (täglich per pg_cron) ─────────────
create or replace function public.purge_expired_data() returns void
language sql security definer set search_path = public as $$
  delete from security_events where created_at < now() - interval '12 months';
  delete from client_warnings where expires_at < now();
  update provider_profiles set photo_check_submitted_at = null
    where photo_check_submitted_at < now() - interval '30 days';       -- Selfie-Einreichung verfällt
  update provider_profiles set available_now_until = null where available_now_until < now();
$$;
revoke execute on function public.purge_expired_data() from public, anon, authenticated;
-- select cron.schedule('harem24-purge', '15 3 * * *', 'select public.purge_expired_data()');
