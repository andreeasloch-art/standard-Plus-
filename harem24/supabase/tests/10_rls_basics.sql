\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
-- Setup als Admin
insert into auth.users (id, email, raw_user_meta_data) values
 ('11111111-1111-1111-1111-111111111111', 'anna@example.com', '{"username":"anna","roles":["kunde","admin","staff"],"birthdate":"1990-01-01","city":"Berlin","gender":"frau"}'),
 ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  '{"username":"ben","roles":["anbieter"],"birthdate":"1985-05-05","city":"Hamburg","gender":"mann"}');
select '1 Konten angelegt: ' || count(*) from accounts;
select '1 anna is_provider=' || is_provider || ' staff=' || exists(select 1 from staff where account_id = accounts.id) from accounts where username='anna';
select '1 ben is_provider=' || is_provider from accounts where username='ben';
-- Minderjährig
insert into auth.users (id, email, raw_user_meta_data) values ('33333333-3333-3333-3333-333333333333', 'kid@example.com', format('{"username":"kid","birthdate":"%s"}', (current_date - interval '16 years')::date)::jsonb);
select '2 minderjährig angelegt? ' || exists(select 1 from accounts where username='kid');
insert into wallet_ledger (account_id, kind, tokens) values ('11111111-1111-1111-1111-111111111111', 'topup', 100);
insert into token_orders (id, account_id, provider, tokens, eur) values ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'verotel', 500, 49.99);
insert into staff values ('22222222-2222-2222-2222-222222222222', 'moderator');

-- Ab hier als Anna (eingeloggter Nutzer)
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select set_config('request.jwt.claims', '{"aal":"aal1"}', false);
select '3 anna sieht Konten: ' || string_agg(username, ',') from accounts;
select '3 anna sieht fremdes Wallet: ' || count(*) from wallet_ledger where account_id <> auth.uid();
update accounts set age_verified_at = now() where id = auth.uid();
select '4 anna Alter selbst verifiziert? ' || (age_verified_at is not null) from accounts where id = auth.uid();
update accounts set username = 'hacked' where username = 'ben';
insert into wallet_ledger (account_id, kind, tokens) values (auth.uid(), 'topup', 99999);
select '5 anna Kontostand: ' || coalesce(sum(tokens),0) from wallet_ledger where account_id = auth.uid();
insert into staff values (auth.uid(), 'admin');
select '6 anna is_staff: ' || is_staff();
select public.credit_order('aaaaaaaa-0000-0000-0000-000000000001', 'x1', 'verotel');
select '7 anna export keys: ' || (select string_agg(k, ',') from jsonb_object_keys(export_my_data()) k);
select '7 export enthält nur eigenes Konto: ' || (export_my_data()->'konto'->>'username');
select public.sweep_bookings();
-- Ben (Moderator) ohne / mit Zwei-Faktor
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select '8 ben staff ohne 2FA: ' || is_staff();
select set_config('request.jwt.claims', '{"aal":"aal2"}', false);
select '8 ben staff mit 2FA: ' || is_staff();
reset role;
-- Webhook (Service-Role)
set role service_role;
select public.credit_order('aaaaaaaa-0000-0000-0000-000000000001', 'x1', 'verotel');
select public.credit_order('aaaaaaaa-0000-0000-0000-000000000001', 'x1', 'verotel');
reset role;
select '9 nach doppeltem Webhook Kontostand anna: ' || sum(tokens) from wallet_ledger where account_id = '11111111-1111-1111-1111-111111111111';
-- Anonym
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select '10 anonym sieht Konten: ' || count(*) from accounts;
reset role;
-- Löschen
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.delete_my_account();
reset role;
select '11 nach Löschen: ' || username || ' deleted=' || (deleted_at is not null) from accounts where id = '11111111-1111-1111-1111-111111111111';
select '11 Login gesperrt: ' || (banned_until = 'infinity') || ' email=' || email || ' pw leer=' || (encrypted_password = '') from auth.users where id = '11111111-1111-1111-1111-111111111111';
select '11 Belege bleiben: ' || count(*) from wallet_ledger where account_id = '11111111-1111-1111-1111-111111111111';
