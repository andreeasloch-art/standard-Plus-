\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111', 'anna@example.com', '{"username":"anna","roles":["kunde"],"birthdate":"1990-01-01"}'),
 ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  '{"username":"ben","roles":["anbieter"],"birthdate":"1985-05-05"}'),
 ('33333333-3333-3333-3333-333333333333', 'cleo@example.com', '{"username":"cleo","roles":["anbieter"],"birthdate":"1992-02-02"}'),
 ('44444444-4444-4444-4444-444444444444', 'mod@example.com',  '{"username":"mod","roles":["kunde"],"birthdate":"1980-01-01"}');
update accounts set age_verified_at = now();
insert into staff (account_id, role) values ('44444444-4444-4444-4444-444444444444', 'moderator');
insert into provider_profiles (account_id, slug, display_name, city, published, verified, emergency_contact_name, emergency_contact_phone, geo_block_cities, banned_words) values
 ('22222222-2222-2222-2222-222222222222', 'ben', 'Ben', 'Berlin', true, true, 'Lena', '+49 151 111', '{Potsdam}', '{drogen}'),
 ('33333333-3333-3333-3333-333333333333', 'cleo', 'Cleo', 'Köln', true, true, null, null, '{}', '{}');
insert into verifications (id, account_id, state, id_front_path, selfie_video_path) values ('aaaaaaaa-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'approved', '2222/front.jpg', '2222/selfie.mp4');

set role authenticated;
-- ── Anna (Kundin) liest Bens Profil
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \g /dev/null
select 'Q öffentliches Profil lesbar: ' || display_name from provider_profiles where slug = 'ben';
select 'Q privat lesbar für Nutzer:innen – ' || string_agg(c || ': ' || case when has_column_privilege('authenticated', 'public.provider_profiles', c, 'select') or has_column_privilege('anon', 'public.provider_profiles', c, 'select') then 'JA (Fehler)' else 'nein' end, ', ')
  from unnest(array['emergency_contact_phone', 'location', 'geo_block_cities', 'banned_words', 'photo_check_submitted_at']) c;
select 'Q fremde private Einstellungen per Funktion: ' || coalesce(my_provider_private()::text, 'keine');
-- ── Ben liest eigene private Einstellungen und ändert sein Profil
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false) \g /dev/null
select 'R eigene private Einstellungen: ' || (my_provider_private()->>'emergency_contact_phone') || ', ' || (my_provider_private()->'geo_block_cities')::text;
update provider_profiles set headline = 'Neu', banned_words = '{drogen,bar}' where account_id = auth.uid();
select 'R eigene Änderung gespeichert: ' || headline from provider_profiles where account_id = auth.uid();
-- ── Warnliste: Ben meldet Anna, Moderation gibt frei, Cleo sieht nur den Inhalt
insert into client_warnings (reporter_id, client_id, reason, details) values (auth.uid(), '11111111-1111-1111-1111-111111111111', 'Nicht erschienen', 'Termin bestätigt, nicht erschienen und nicht abgesagt.');
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false) \g /dev/null
select set_config('request.jwt.claims', '{"aal":"aal2"}', false) \g /dev/null
update client_warnings set status = 'freigegeben';
select 'S Moderation hat freigegeben: ' || count(*) from client_warnings where status = 'freigegeben';
select set_config('request.jwt.claims', '', false) \g /dev/null
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false) \g /dev/null
select 'S Cleo sieht Rohdaten (mit Melder-ID): ' || count(*) from client_warnings;
select 'S Cleo sieht Warnung über anna: ' || count(*) from warnings_about('anna');
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \g /dev/null
select 'S Anna sieht Warnung über anna (keine Anbieterin): ' || count(*) from warnings_about('anna');
select 'T Anna sieht Einträge über sich: ' || count(*) from warnings_about_me();
select object_to_warning((select id from warnings_about_me() limit 1), 'Ich war da, niemand hat geöffnet.');
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false) \g /dev/null
select 'T nach Widerspruch für Cleo sichtbar: ' || count(*) from warnings_about('anna');
-- ── KYC-Zugriff
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false) \g /dev/null
select 'U Nicht-Staff bekommt Pfad: ' || log_kyc_access('aaaaaaaa-0000-0000-0000-000000000001', 'id_front', 'Neugier');
insert into kyc_access_log (verification_id, file, reason) values ('aaaaaaaa-0000-0000-0000-000000000001', 'id_front', 'gefälscht');
select set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false) \g /dev/null
select set_config('request.jwt.claims', '{"aal":"aal1"}', false) \g /dev/null
select 'U Staff ohne 2FA bekommt Pfad: ' || log_kyc_access('aaaaaaaa-0000-0000-0000-000000000001', 'id_front', 'Prüfung');
select set_config('request.jwt.claims', '{"aal":"aal2"}', false) \g /dev/null
select 'U Staff mit 2FA bekommt Pfad: ' || log_kyc_access('aaaaaaaa-0000-0000-0000-000000000001', 'id_front', 'Erstprüfung Ausweis');
select 'U Protokolleinträge: ' || count(*) from kyc_access_log;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false) \g /dev/null
select 'V Ben sieht Zugriffe in seiner Auskunft: ' || jsonb_array_length(export_my_data()->'verifizierung_zugriffe') || ', Notfallkontakt in Auskunft: ' || (export_my_data()->'anbieter_private_einstellungen'->>'emergency_contact_name');
select 'V Basis-Auskunft direkt aufrufbar: ' || (export_my_data_base() is not null);
select 'V KYC-Löschfrist für Nutzer:innen aufrufbar: ' || purge_kyc_documents('1 day');
reset role;
update accounts set deleted_at = now() - interval '2 days' where id = '22222222-2222-2222-2222-222222222222';
select 'W KYC-Unterlagen geleert nach Frist: ' || purge_kyc_documents('1 day');
select 'W Pfade übrig: ' || count(*) filter (where id_front_path is not null or selfie_video_path is not null) from verifications;
