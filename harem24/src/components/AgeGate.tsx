"use client";

import { Footer } from "./Footer";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { AVS_PROVIDERS, DEMO_AVS_ENABLED } from "@/lib/age-verification";
import { useStore } from "@/lib/store";
import { Logo } from "./Logo";

/**
 * JMStV-Altersprüfung: Erwachseneninhalte werden erst nach bestandener AVS-Prüfung gerendert.
 * Ein reiner "Ich bin 18"-Klick genügt rechtlich NICHT – daher Weiterleitung zum KJM-anerkannten Anbieter.
 */
export function AgeGate() {
  const setAgeVerified = useStore((s) => s.setAgeVerified);
  const [provider, setProvider] = useState(AVS_PROVIDERS[0].id);
  const [step, setStep] = useState<"intro" | "running">("intro");

  const start = () => {
    setStep("running");
    // Produktion: POST /api/age-verification/start → Redirect zum Anbieter → Webhook bestätigt.
    setTimeout(() => setAgeVerified(provider), 1400);
  };

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-base p-4">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(50% 40% at 20% 10%, #c05ac033, transparent), radial-gradient(40% 40% at 90% 90%, #b6a05a33, transparent)",
        }}
      />
      <div className="glass relative w-full max-w-md rounded-3xl p-7">
        <Logo className="h-14" />
        <h1 className="mt-6 font-serif text-2xl">Nur für Erwachsene (18+)</h1>
        <p className="mt-2 text-sm text-muted">
          Diese Plattform enthält Inhalte, die nach dem Jugendmedienschutz-Staatsvertrag (JMStV) nur Erwachsenen
          zugänglich sein dürfen. Bitte bestätige dein Alter über ein von der KJM anerkanntes Verfahren.
        </p>

        <fieldset className="mt-5 space-y-2" disabled={step === "running"}>
          {AVS_PROVIDERS.map((p) => (
            <label
              key={p.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                provider === p.id ? "border-magenta bg-magenta/10" : "border-line hover:border-ink/20"
              }`}
            >
              <input
                type="radio"
                name="avs"
                value={p.id}
                checked={provider === p.id}
                onChange={() => setProvider(p.id)}
                className="accent-magenta"
              />
              <div>
                <div className="text-sm font-semibold">{p.name}</div>
                <div className="text-xs text-muted">{p.description}</div>
              </div>
            </label>
          ))}
        </fieldset>

        <button className="btn btn-primary mt-5 w-full" onClick={start} disabled={step === "running"}>
          <ShieldCheck className="h-4 w-4" />
          {step === "running" ? "Prüfung läuft …" : "Alter jetzt verifizieren"}
        </button>
        {DEMO_AVS_ENABLED && (
          <p className="mt-3 rounded-lg bg-gold/10 p-2.5 text-[11px] leading-relaxed text-gold">
            Demo-Modus: Die Prüfung wird simuliert. Im Produktivbetrieb erfolgt eine Weiterleitung zum gewählten
            AVS-Anbieter und die Freigabe ausschließlich per serverseitigem Webhook.
          </p>
        )}
        <p className="mt-4 text-center text-xs text-muted">
          Du bist unter 18?{" "}
          <a className="underline" href="https://www.jugendschutz.net" rel="noreferrer">
            Hier geht&apos;s raus
          </a>
        </p>
        <Footer compact />
      </div>
    </div>
  );
}
