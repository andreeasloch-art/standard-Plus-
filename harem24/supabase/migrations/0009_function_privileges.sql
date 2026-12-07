-- Harem24 – Funktionsrechte nachgeschärft (Durchgang 4: Sicherheit)
-- Kampagnenzähler nur noch über /api/campaign (Service-Role, mit Herkunftsprüfung und Rate-Limit):
-- direkte Aufrufe hätten das Rate-Limit umgangen und die Statistik verfälschen können.
revoke execute on function public.track_campaign(text, text) from public, anon, authenticated;
-- Trigger-Funktionen sind keine RPCs
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.on_verification_reviewed() from public, anon, authenticated;
revoke execute on function public.consume_deposit_authorization() from public, anon, authenticated;
-- Auszahlungsprüfung nur serverseitig; Sicherheitsprotokoll nur für angemeldete Konten
revoke execute on function public.can_payout(uuid) from public, anon, authenticated;
revoke execute on function public.log_security_event(text, text) from public, anon;
grant execute on function public.log_security_event(text, text) to authenticated;
