"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: InstallEvent | null = null;

/** Service Worker anmelden (nur im Produktions-Build) und Installations-Angebot abfangen */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
    const onPrompt = (e: Event) => {
      e.preventDefault();
      deferred = e as InstallEvent;
      window.dispatchEvent(new Event("h24-installable"));
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);
  return null;
}

/** Karte „App installieren“ – Android/Chrome mit einem Klick, iPhone mit kurzer Anleitung */
export function InstallCard() {
  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    setCanInstall(!!deferred);
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    setIos(/iPhone|iPad/.test(navigator.userAgent));
    const on = () => setCanInstall(true);
    window.addEventListener("h24-installable", on);
    return () => window.removeEventListener("h24-installable", on);
  }, []);
  if (installed) return null;
  return (
    <div className="card flex flex-wrap items-center gap-4 p-5" id="app">
      <Smartphone className="h-8 w-8 shrink-0 text-magenta" />
      <div className="min-w-0 flex-1">
        <h2 className="font-serif text-xl">Harem24 als App</h2>
        <p className="text-sm text-muted">
          {ios ? (
            <>Tippe in Safari auf <Share className="inline h-3.5 w-3.5" /> „Teilen“ und dann „Zum Home-Bildschirm“.</>
          ) : (
            "Direkt auf dem Startbildschirm, ohne App-Store, mit neutralem Namen. Es werden keine Inhalte auf dem Gerät gespeichert."
          )}
        </p>
      </div>
      {canInstall && (
        <button
          className="btn btn-primary"
          onClick={async () => {
            await deferred?.prompt();
            deferred = null;
            setCanInstall(false);
          }}
        >
          <Download className="h-4 w-4" /> Installieren
        </button>
      )}
    </div>
  );
}
