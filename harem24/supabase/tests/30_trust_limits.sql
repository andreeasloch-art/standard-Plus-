\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111', 'anna@example.com', '{"username":"anna","roles":["kunde"],"birthdate":"1990-01-01"}'),
 ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  '{"username":"ben","roles":["anbieter"],"birthdate":"1985-05-05"}');
update accounts set age_verified_at = now();
insert into provider_profiles (account_id, slug, display_name, city, published, verified, geo_block_countries) values ('22222222-2222-2222-2222-222222222222', 'ben', 'Ben', 'Berlin', true, true, '{AT}');
insert into wallet_ledger (account_id, kind, tokens) values ('11111111-1111-1111-1111-111111111111', 'topup', 1000);
insert into campaigns (provider_id, name, code) values ('22222222-2222-2222-2222-222222222222', 'Instagram', 'insta-ab12');

set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \g /dev/null
-- Geo-Blocking: Besucherin aus Deutschland sieht Ben, aus Österreich nicht
select set_config('request.headers', '{"cf-ipcountry":"DE"}', false) \g /dev/null
select 'J Sichtbar aus DE: ' || count(*) from provider_profiles where account_id = '22222222-2222-2222-2222-222222222222';
select set_config('request.headers', '{"cf-ipcountry":"AT"}', false) \g /dev/null
select 'J Sichtbar aus AT: ' || count(*) from provider_profiles where account_id = '22222222-2222-2222-2222-222222222222';
-- Ausgabenlimit 300: 250 ok, weitere 100 abgelehnt
select public.set_spend_limit(300);
select 'K erste Ausgabe ok, Rest: ' || public.spend_tokens(250, 'tip', '22222222-2222-2222-2222-222222222222', 'test');
select public.spend_tokens(100, 'tip', '22222222-2222-2222-2222-222222222222', 'test');
-- Erhöhen wirkt nicht sofort
select public.set_spend_limit(1000);
select 'K Limit nach Erhöhung (sofort): ' || monthly_tokens || ', wartet bis morgen: ' || (pending_effective_at > now() + interval '23 hours') from spend_limits;
update spend_limits set monthly_tokens = 1;
select 'K Limit selbst überschreiben: ' || monthly_tokens from spend_limits;
-- Kampagnen-Zähler nur über die Funktion
reset role; set role anon;
select public.track_campaign('insta-ab12', 'click');   -- direkt: verweigert (nur Server)
reset role;
select public.track_campaign('insta-ab12', 'click');   -- Server (Service-Role)
select public.track_campaign('insta-ab12', 'evil');
select 'L Kampagne: ' || clicks || ' Klick, ' || signups || ' Anmeldungen' from campaigns;
-- Anbieter: Foto-Prüfung fälschen, Zähler fälschen, „Jetzt verfügbar“ zu lange
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false) \g /dev/null
update provider_profiles set photos_verified_at = now(), available_now_until = now() + interval '3 hours' where account_id = auth.uid();
select 'M Foto geprüft (selbst gesetzt): ' || coalesce(photos_verified_at::text, 'nein') || ', verfügbar gesetzt: ' || (available_now_until is not null) from provider_profiles where account_id = auth.uid();
update provider_profiles set available_now_until = now() + interval '3 days' where account_id = auth.uid();
update campaigns set clicks = 9999;
reset role;
select 'M Kampagnen-Klicks nach Fälschungsversuch: ' || clicks from campaigns;
