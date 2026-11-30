\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111', 'anna@example.com', '{"username":"anna","roles":["kunde"],"birthdate":"1990-01-01"}'),
 ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  '{"username":"ben","roles":["anbieter"],"birthdate":"1985-05-05"}'),
 ('33333333-3333-3333-3333-333333333333', 'cleo@example.com', '{"username":"cleo","roles":["anbieter"],"birthdate":"1992-02-02"}');
update accounts set age_verified_at = now() where username in ('anna','ben');
insert into provider_profiles (account_id, slug, display_name, city, published, verified) values ('22222222-2222-2222-2222-222222222222', 'ben', 'Ben', 'Berlin', true, true);
insert into provider_prices (account_id, offer, unit, eur) values ('22222222-2222-2222-2222-222222222222', 'begleitung', 'stunde', 200);

set role authenticated;
-- ── Cleo (nicht geprüft) versucht, sich selbst zu verifizieren
select set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', false) \g /dev/null
update accounts set age_verified_at = now(), premium_until = now() + interval '10 years', birthdate = '1970-01-01' where id = auth.uid();
select 'A Cleo Alter verifiziert: ' || (age_verified_at is not null) || ', Premium: ' || (premium_until is not null) || ', Geburtsdatum: ' || birthdate from accounts where id = auth.uid();
insert into provider_profiles (account_id, slug, display_name, city, published, verified, vip, top_listing_until) values (auth.uid(), 'cleo', 'Cleo', 'Köln', true, true, true, now() + interval '1 year');
select 'B Cleo Profil verifiziert: ' || verified || ', VIP: ' || vip || ', Top: ' || (top_listing_until is not null) from provider_profiles where account_id = auth.uid();
update provider_profiles set verified = true, vip = true where account_id = auth.uid();
select 'B Cleo nach Update verifiziert: ' || verified || ', VIP: ' || vip from provider_profiles where account_id = auth.uid();
update accounts set username = 'cleo_neu', city = 'Köln' where id = auth.uid();
select 'C erlaubte Änderung (Name/Stadt): ' || username || '/' || city from accounts where id = auth.uid();

-- ── Anna: Bewertung ohne Buchung, Buchung ohne Zahlung
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \g /dev/null
insert into reviews (provider_id, author_id, rating, text, verified_booking) values ('22222222-2222-2222-2222-222222222222', auth.uid(), 5, 'Fake', true);
select 'D Fake-Bewertungen: ' || count(*) from reviews;
insert into bookings (provider_id, client_id, offer, unit, quantity, unit_price_eur, price_eur, deposit_eur, starts_at, ends_at, location_type, location_text, message, status, deposit_state)
  values ('22222222-2222-2222-2222-222222222222', auth.uid(), 'begleitung', 'stunde', 1, 200, 200, 60, now() + interval '2 days', now() + interval '2 days 1 hour', 'hotel', 'Hotel Mitte', 'Hallo, ich freue mich auf das Treffen!', 'requested', 'authorized');
select 'E Buchungen ohne Zahlung: ' || count(*) from bookings;
insert into reports (reporter_id, target_id, reason, status) values (auth.uid(), '22222222-2222-2222-2222-222222222222', 'test', 'closed');
reset role;
select 'F Meldung Status: ' || status from reports;

-- ── Jetzt mit echter Anzahlung (Server trägt Freigabe ein)
insert into deposit_authorizations (id, account_id, provider_id, eur) values ('vt_123', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 60);
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \g /dev/null
insert into deposit_authorizations (id, account_id, provider_id, eur) values ('fake', auth.uid(), '22222222-2222-2222-2222-222222222222', 60);
insert into bookings (provider_id, client_id, offer, unit, quantity, unit_price_eur, price_eur, deposit_eur, starts_at, ends_at, location_type, location_text, message, status, deposit_state, deposit_authorization)
  values ('22222222-2222-2222-2222-222222222222', auth.uid(), 'begleitung', 'stunde', 1, 200, 200, 60, now() + interval '2 days', now() + interval '2 days 1 hour', 'hotel', 'Hotel Mitte', 'Hallo, ich freue mich auf das Treffen!', 'requested', 'authorized', 'vt_123');
select 'G Buchung mit echter Anzahlung: ' || count(*) from bookings;
insert into bookings (provider_id, client_id, offer, unit, quantity, unit_price_eur, price_eur, deposit_eur, starts_at, ends_at, location_type, location_text, message, status, deposit_state, deposit_authorization)
  values ('22222222-2222-2222-2222-222222222222', auth.uid(), 'begleitung', 'stunde', 1, 200, 200, 60, now() + interval '5 days', now() + interval '5 days 1 hour', 'hotel', 'Hotel Mitte', 'Hallo, ich freue mich auf das Treffen!', 'requested', 'authorized', 'vt_123');
select 'H Freigabe doppelt eingelöst: ' || (count(*) > 1) from bookings;
reset role;
update bookings set status = 'completed';
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false) \g /dev/null
insert into reviews (provider_id, author_id, booking_id, rating, text, verified_booking) select '22222222-2222-2222-2222-222222222222', auth.uid(), id, 5, 'Echt toll', false from bookings limit 1;
select 'I Bewertung nach Buchung: ' || count(*) || ', verifiziert: ' || bool_and(verified_booking) from reviews;
reset role;
