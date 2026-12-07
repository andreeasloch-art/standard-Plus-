-- Harem24 – Datenschutz für Anbieter:innen
-- 1) Private Profilspalten (Notfallkontakt, genauer Standort, Geo-Sperren, Sperrwörter …) sind für andere nicht lesbar
-- 2) Warnliste: Melder:in bleibt für andere Anbieter:innen anonym; Betroffene sehen Einträge und können widersprechen
-- 3) Ausweis-/KYC-Dateien: Zugriff nur über protokollierte Funktion (Staff + 2FA), Betroffene sehen die Zugriffe
-- 4) Löschfrist für Verifizierungsunterlagen gelöschter oder abgelehnter Konten

-- ───────────── 1) Spaltenrechte auf provider_profiles ─────────────
-- Tabellenrecht entziehen und nur öffentliche Spalten freigeben (Spaltenrechte greifen erst ohne Tabellenrecht).
revoke select on public.provider_profiles from anon, authenticated;
grant select (
  account_id, slug, display_name, headline, about, city, region, languages, offers, height_cm, figure, hair, eyes,
  likes, no_gos, status, travel_destination, available_from, verified, vip, top_listing_until, chat_pricing,
  chat_price_tokens, private_show_tokens_per_min, subscription_eur, published, updated_at, tip_before_first_message,
  available_now_until, working_hours, photos_verified_at, record_live, traits
) on public.provider_profiles to anon, authenticated;
-- privat bleiben: location, emergency_contact_name, emergency_contact_phone, photo_check_submitted_at,
--                 geo_block_countries, geo_block_cities, banned_words, blur_face

-- Die eigenen privaten Einstellungen liest die Anbieterin über diese Funktion
create or replace function public.my_provider_private() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'emergency_contact_name', p.emergency_contact_name, 'emergency_contact_phone', p.emergency_contact_phone,
    'geo_block_countries', p.geo_block_countries, 'geo_block_cities', p.geo_block_cities,
    'banned_words', p.banned_words, 'blur_face', p.blur_face, 'photo_check_submitted_at', p.photo_check_submitted_at)
  from provider_profiles p where p.account_id = auth.uid();
$$;
revoke execute on function public.my_provider_private() from public, anon;
grant execute on function public.my_provider_private() to authenticated;

-- ───────────── 2) Warnliste ─────────────
drop policy if exists "warnings verified read" on public.client_warnings;
create policy "warnings own or staff" on public.client_warnings for select using (reporter_id = auth.uid() or is_staff());

-- Verifizierte Anbieter:innen sehen freigegebene Einträge zu einem Nutzernamen – ohne Melder:in
create or replace function public.warnings_about(p_username text)
returns table (reason text, details text, created_at timestamptz, expires_at timestamptz)
language sql stable security definer set search_path = public as $$
  select w.reason, w.details, w.created_at, w.expires_at
  from client_warnings w join accounts a on a.id = w.client_id
  where a.username = p_username and w.status = 'freigegeben' and w.expires_at > now()
    and exists (select 1 from provider_profiles p where p.account_id = auth.uid() and p.verified);
$$;
revoke execute on function public.warnings_about(text) from public, anon;
grant execute on function public.warnings_about(text) to authenticated;

-- Betroffene sehen alle Einträge über sich (ohne Melder:in)
create or replace function public.warnings_about_me()
returns table (id uuid, reason text, details text, status text, created_at timestamptz, expires_at timestamptz)
language sql stable security definer set search_path = public as $$
  select w.id, w.reason, w.details, w.status, w.created_at, w.expires_at
  from client_warnings w where w.client_id = auth.uid() and w.expires_at > now();
$$;
revoke execute on function public.warnings_about_me() from public, anon;
grant execute on function public.warnings_about_me() to authenticated;

-- Widerspruch (Art. 21 DSGVO): Eintrag ist sofort nicht mehr sichtbar, bis die Moderation neu entscheidet
alter table public.client_warnings add column if not exists objection text check (char_length(objection) <= 1000);
create or replace function public.object_to_warning(p_id uuid, p_statement text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_statement, '')) not between 10 and 1000 then raise exception 'statement_length'; end if;
  update client_warnings set status = 'widersprochen', objection = p_statement
   where id = p_id and client_id = auth.uid() and status in ('in_pruefung', 'freigegeben');
  if not found then raise exception 'not_found'; end if;
end $$;
revoke execute on function public.object_to_warning(uuid, text) from public, anon;
grant execute on function public.object_to_warning(uuid, text) to authenticated;

-- ───────────── 3) KYC-Zugriffe nur protokolliert ─────────────
create table if not exists public.kyc_access_log (
  id bigint generated always as identity primary key,
  verification_id uuid not null references public.verifications on delete cascade,
  staff_id uuid references public.accounts on delete set null,
  file text not null check (file in ('id_front', 'id_back', 'selfie_video', 'prostschg')),
  reason text not null check (char_length(reason) between 5 and 200),
  created_at timestamptz not null default now()
);
alter table public.kyc_access_log enable row level security;
create policy "kyc log staff read" on public.kyc_access_log for select using (is_staff());
-- kein insert/update/delete für Rollen: nur über die Funktion unten

-- Direkter Lesezugriff auf den kyc-Bucket entfällt: Dateien gibt es nur als kurz gültige signierte URL
-- aus /api/admin/kyc-file, nachdem diese Funktion den Zugriff protokolliert hat.
drop policy if exists "kyc staff read" on storage.objects;

create or replace function public.log_kyc_access(p_verification uuid, p_file text, p_reason text) returns text
language plpgsql security definer set search_path = public as $$
declare v verifications; path text;
begin
  if not is_staff() then raise exception 'forbidden'; end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then raise exception 'mfa_required'; end if;
  select * into v from verifications where id = p_verification;
  if not found then raise exception 'not_found'; end if;
  path := case p_file when 'id_front' then v.id_front_path when 'id_back' then v.id_back_path
                      when 'selfie_video' then v.selfie_video_path when 'prostschg' then v.prostschg_path end;
  if path is null then raise exception 'no_file'; end if;
  insert into kyc_access_log (verification_id, staff_id, file, reason) values (p_verification, auth.uid(), p_file, p_reason);
  return path;
end $$;
revoke execute on function public.log_kyc_access(uuid, text, text) from public, anon;
grant execute on function public.log_kyc_access(uuid, text, text) to authenticated;

-- ───────────── Auskunft um KYC-Zugriffe und Warnliste ergänzen ─────────────
alter function public.export_my_data() rename to export_my_data_base;
revoke execute on function public.export_my_data_base() from public, anon, authenticated;
create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select export_my_data_base() || jsonb_build_object(
    'anbieter_private_einstellungen', my_provider_private(),
    'verifizierung', (select coalesce(jsonb_agg(jsonb_build_object('status', v.state, 'eingereicht', v.submitted_at,
        'geprueft', v.reviewed_at, 'prostschg_gueltig_bis', v.prostschg_valid_until)), '[]') from verifications v where v.account_id = auth.uid()),
    -- wann welche Datei zu welchem Zweck angesehen wurde (Moderator:in wird nicht namentlich genannt)
    'verifizierung_zugriffe', (select coalesce(jsonb_agg(jsonb_build_object('datei', l.file, 'zweck', l.reason, 'zeitpunkt', l.created_at) order by l.created_at desc), '[]')
        from kyc_access_log l join verifications v on v.id = l.verification_id where v.account_id = auth.uid())
  ) where auth.uid() is not null;
$$;
revoke execute on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;

-- ───────────── 4) Löschfrist Verifizierungsunterlagen ─────────────
-- Die Dauer legt die Rechtsberatung fest (p_keep). Die Funktion leert die Dateipfade; ein Storage-Job
-- löscht anschließend alle Dateien im kyc-Bucket, auf die kein Pfad mehr zeigt.
create or replace function public.purge_kyc_documents(p_keep interval) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update verifications v set id_front_path = null, id_back_path = null, selfie_video_path = null, prostschg_path = null
   where (v.id_front_path is not null or v.id_back_path is not null or v.selfie_video_path is not null or v.prostschg_path is not null)
     and ((v.state = 'rejected' and v.reviewed_at < now() - p_keep)
       or exists (select 1 from accounts a where a.id = v.account_id and a.deleted_at < now() - p_keep));
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.purge_kyc_documents(interval) from public, anon, authenticated;
