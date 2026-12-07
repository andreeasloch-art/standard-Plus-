"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { tabSessionAlive, useStore } from "@/lib/store";
import { getCampaignCode, setCampaignCode } from "@/lib/campaign";

export const IDLE_MINUTES = 30;
const REMEMBER_DAYS = 30;

/**
 * Sitzungsschutz im Browser:
 * – ohne „Angemeldet bleiben“: Abmeldung nach 30 min Inaktivität und beim Schließen des Browsers
 * – mit „Angemeldet bleiben“: spätestens nach 30 Tagen neu anmelden
 * – Abmeldung in einem Tab gilt sofort für alle Tabs
 * – Supabase: serverseitige Abmeldung (z. B. Passwort geändert) wird übernommen
 */
export function SessionGuard() {
  const hydrated = useStore((s) => s.hydrated);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!hydrated) return;
    const st = useStore.getState();
    // Altbestand ohne Sitzung (frühere Demo-Version) → abmelden
    if (st.user && !st.session) useStore.setState({ user: null });

    const check = () => {
      const { session, logout } = useStore.getState();
      if (!session) return;
      const idle = Date.now() - new Date(session.lastActive).getTime();
      const age = Date.now() - new Date(session.startedAt).getTime();
      if (!session.remember && !tabSessionAlive()) return logout("logout");
      if ((!session.remember && idle > IDLE_MINUTES * 60_000) || age > REMEMBER_DAYS * 864e5) {
        logout("timeout");
        router.push("/anmelden?abgemeldet=inaktiv");
      }
    };
    check();
    const iv = setInterval(check, 30_000);

    let last = 0;
    const activity = () => {
      if (Date.now() - last < 60_000) return;
      last = Date.now();
      useStore.getState().touchSession();
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, activity, { passive: true }));

    // Änderungen aus anderen Tabs übernehmen (z. B. Abmeldung)
    const onStorage = (e: StorageEvent) => {
      if (e.key === "harem24-demo") void useStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);

    let unsubscribe: (() => void) | undefined;
    void getSupabaseBrowser().then((sb) => {
      const sub = sb?.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT" && useStore.getState().session) useStore.getState().logout("logout");
      });
      unsubscribe = () => sub?.data.subscription.unsubscribe();
    });

    return () => {
      clearInterval(iv);
      events.forEach((e) => window.removeEventListener(e, activity));
      window.removeEventListener("storage", onStorage);
      unsubscribe?.();
    };
  }, [hydrated, router]);

  // Kampagnen-Links (?c=code): Klick zählen. Bewusst OHNE Cookie/Speicher auf dem Gerät (§ 25 TDDDG) –
  // der Code bleibt nur im Arbeitsspeicher dieser Seite, bis zur Registrierung oder bis zum Schließen.
  useEffect(() => {
    if (!hydrated) return;
    const code = new URLSearchParams(window.location.search).get("c");
    if (!code || !/^[a-z0-9-]{3,24}$/.test(code) || getCampaignCode() === code) return;
    setCampaignCode(code);
    // Demo: Zähler im lokalen Anbieterprofil. Produktion: POST /api/campaign → track_campaign()
    useStore.setState((s) => ({ provider: { ...s.provider, campaigns: s.provider.campaigns.map((c) => (c.code === code ? { ...c, clicks: c.clicks + 1 } : c)) } }));
    void fetch("/api/campaign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, kind: "click" }) }).catch(() => {});
  }, [hydrated]);

  // Seitenwechsel zählt als Aktivität
  useEffect(() => {
    if (useStore.getState().session) useStore.getState().touchSession();
  }, [pathname]);

  return null;
}
