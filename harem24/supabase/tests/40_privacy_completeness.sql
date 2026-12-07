\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111', 'anna@example.com', '{"username":"anna","roles":["kunde"],"birthdate":"1990-01-01"}'),
 ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  '{"username":"ben","roles":["anbieter"],"birthdate":"1985-05-05"}');
insert into provider_profiles (account_id, slug, display_name, city, published, verified, banned_words, geo_block_cities) values ('22222222-2222-2222-2222-222222222222', 'ben', 'Ben', 'Berlin', true, true, '{test}', '{Berlin}');
insert into saved_searches (account_id, name, filters) values ('11111111-1111-1111-1111-111111111111', 'Berlin', '{}');
insert into spend_limits (account_id, monthly_tokens) values ('11111111-1111-1111-1111-111111111111', 500);
insert into campaigns (provider_id, name, code) values ('22222222-2222-2222-2222-222222222222', 'Insta', 'insta-x1');
insert into trusted_contacts (provider_id, name, phone) values ('22222222-2222-2222-2222-222222222222', 'Lena', '+49 151 0');
insert into client_warnings (reporter_id, client_id, reason, details) values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Nicht erschienen', 'Termin bestätigt, nicht erschienen und nicht abgesagt.');
insert into security_events (account_id, kind, created_at) values ('11111111-1111-1111-1111-111111111111', 'login', now() - interval '13 months'), ('11111111-1111-1111-1111-111111111111', 'login', now());
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \g /dev/null
select 'N Export Anna enthält: ' || (select string_agg(k, ',') from jsonb_object_keys(export_my_data()) k where k in ('gespeicherte_suchen','ausgabenlimit','warnlisten_eintraege_ueber_mich'));
select 'N Warnliste über Anna verrät Melder-ID: ' || case when (export_my_data()->'warnlisten_eintraege_ueber_mich')::text like '%2222%' then 'JA (Fehler)' else 'nein' end;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false) \g /dev/null
select 'N Export Ben enthält: ' || (select string_agg(k, ',') from jsonb_object_keys(export_my_data()) k where k in ('kampagnen','notfallkontakt','eigene_warnlisten_eintraege'));
select public.delete_my_account();
reset role;
select 'O nach Löschung Ben – Kampagnen ' || (select count(*) from campaigns) || ', Notfallkontakt ' || (select count(*) from trusted_contacts) || ', eigene Warnungen ' || (select count(*) from client_warnings) || ', Sperrwörter ' || (select cardinality(banned_words) from provider_profiles where account_id = '22222222-2222-2222-2222-222222222222');
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \g /dev/null
select public.delete_my_account();
reset role;
select 'O nach Löschung Anna – Suchen ' || (select count(*) from saved_searches) || ', Limit ' || (select count(*) from spend_limits) || ', Protokoll ' || (select count(*) from security_events);
insert into security_events (account_id, kind, created_at) values ('11111111-1111-1111-1111-111111111111', 'login', now() - interval '13 months'), ('11111111-1111-1111-1111-111111111111', 'login', now());
select public.purge_expired_data();
select 'P Löschfrist: Protokolleinträge übrig ' || count(*) from security_events;
set role authenticated;
do $$ begin perform public.purge_expired_data(); raise notice 'x'; exception when insufficient_privilege then null; end $$;
select 'P Löschfrist-Funktion für Nutzer:innen aufrufbar: ' || case when has_function_privilege('authenticated', 'public.purge_expired_data()', 'execute') then 'JA (Fehler)' else 'nein' end;
reset role;
