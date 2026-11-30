"use client";

import { useState } from "react";
import { Flag, X } from "lucide-react";
import { useStore } from "@/lib/store";

const REASONS = [
  "Fake-Profil / Bilder nicht echt",
  "Verdacht auf Minderjährigkeit",
  "Verdacht auf Zwang oder Menschenhandel",
  "Betrug / Vorkasse außerhalb der Plattform",
  "Belästigung oder Beleidigung",
  "Inhalte ohne Einverständnis",
  "Sonstiges",
];

export function ReportDialog({ profileId, name, onClose }: { profileId: string; name: string; onClose: () => void }) {
  const report = useStore((s) => s.report);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);
  const urgent = reason.includes("Minderjährig") || reason.includes("Zwang");

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div className="glass w-full max-w-md rounded-t-3xl p-6 sm:rounded-3xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal aria-label="Profil melden">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-serif text-xl">
            <Flag className="h-5 w-5 text-magenta" /> {name} melden
          </h2>
          <button onClick={onClose} aria-label="Schließen" className="btn btn-ghost !p-2">
            <X className="h-4 w-4" />
          </button>
        </div>
        {sent ? (
          <div className="mt-5 space-y-3 text-sm">
            <p>Danke. Unser Moderationsteam prüft die Meldung vertraulich{urgent ? " mit höchster Priorität" : ""}.</p>
            {urgent && (
              <p className="rounded-lg bg-magenta/15 p-3 text-magenta">
                Bei akuter Gefahr: Polizei 110. Hilfetelefon „Gewalt gegen Frauen“ 116 016 (24/7, anonym).
              </p>
            )}
            <button className="btn btn-primary w-full" onClick={onClose}>Schließen</button>
          </div>
        ) : (
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              report(profileId, reason, details);
              setSent(true);
            }}
          >
            <div className="space-y-1.5">
              {REASONS.map((r) => (
                <label key={r} className="flex items-center gap-2 text-sm">
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-magenta" /> {r}
                </label>
              ))}
            </div>
            <textarea className="input min-h-24" placeholder="Details (optional, vertraulich)" value={details} onChange={(e) => setDetails(e.target.value)} />
            <button className="btn btn-primary w-full">Meldung senden</button>
          </form>
        )}
      </div>
    </div>
  );
}
