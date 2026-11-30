"use client";

import Link from "next/link";
import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/**
 * Admin: Verifizierungs-Warteschlange & Meldungen.
 * Produktion: nur für Rolle `moderator`/`admin` (RLS + Middleware), Vier-Augen-Prinzip,
 * Dokumente via kurzlebiger signierter URLs, Audit-Log jeder Entscheidung.
 */
export default function AdminVerificationPage() {
  const user = useStore((s) => s.user);
  const session = useStore((s) => s.session);
  const hydrated = useStore((s) => s.hydrated);
  if (!hydrated) return null;
  // Produktion: middleware.ts lässt nur Accounts aus `staff` mit Zwei-Faktor (aal2) durch.
  // Demo: mindestens angemeldet und mit aktiver Zwei-Faktor-Anmeldung.
  if (!user || !session?.mfa)
    return (
      <div className="card mx-auto mt-6 max-w-md space-y-3 p-6 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-magenta" />
        <h1 className="font-serif text-2xl">Kein Zugriff</h1>
        <p className="text-sm text-muted">Der Moderationsbereich ist nur für Moderator:innen. Sie müssen mit Zwei-Faktor angemeldet sein.</p>
        <Link href={user ? "/konto#sicherheit" : "/anmelden?next=/admin/verifizierung"} className="btn btn-primary">{user ? "Zwei-Faktor einrichten" : "Anmelden"}</Link>
      </div>
    );
  return <AdminQueue />;
}

function AdminQueue() {
  const submissions = useStore((s) => s.submissions);
  const reports = useStore((s) => s.reports);
  const review = useStore((s) => s.reviewSubmission);
  const [notes, setNotes] = useState<Record<string, string>>({});

  return (
    <div className="mx-auto max-w-5xl space-y-8 py-4">
      <div>
        <h1 className="font-serif text-3xl">Admin · Verifizierung</h1>
        <p className="text-sm text-muted">Demo-Ansicht. In Produktion nur für Konten mit Moderator-Rolle; jede Entscheidung landet im Audit-Log.</p>
      </div>

      <section>
        <h2 className="mb-3 font-serif text-xl">Warteschlange ({submissions.filter((s) => s.state === "pending").length})</h2>
        {submissions.length === 0 && <p className="card p-6 text-center text-muted">Keine Einreichungen.</p>}
        <div className="space-y-3">
          {submissions.map((s) => (
            <article key={s.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <b>{s.username}</b> <span className="text-sm text-muted">· {new Date(s.submittedAt).toLocaleString("de-DE")}</span>
                </div>
                <span className={cn("chip", s.state === "pending" && "text-gold", s.state === "approved" && "text-emerald-300", s.state === "rejected" && "text-red-300")}>{s.state}</span>
              </div>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div>Angebote: {s.offers.join(", ") || "Cam/Content"}</div>
                <div>Notfallkontakt: {s.emergencyContact.name} ({s.emergencyContact.phone})</div>
                <div>Ausweis: {s.idFront && s.idBack ? "✓ vorhanden" : "✕"}</div>
                <div>Selfie-Video: {s.selfieVideo ? "✓ vorhanden" : "✕"}</div>
                {s.prostSchGNumber && <div>ProstSchG: Nr. {s.prostSchGNumber}, gültig bis {s.prostSchGValidUntil}</div>}
                <div>Erklärungen: {s.consents.length}/5</div>
              </div>
              {s.idFront?.startsWith("blob:") && (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {[s.idFront, s.idBack].map((u, i) => u && <img key={i} src={u} alt="Ausweis" className="h-28 rounded-lg" />)}
                  {s.selfieVideo?.startsWith("blob:") && <video src={s.selfieVideo} controls className="h-28 rounded-lg" />}
                </div>
              )}
              {s.state === "pending" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <input className="input max-w-xs" placeholder="Notiz (bei Ablehnung Pflicht)" value={notes[s.id] ?? ""} onChange={(e) => setNotes({ ...notes, [s.id]: e.target.value })} />
                  <button className="btn btn-primary" onClick={() => review(s.id, "approved")}>Freigeben</button>
                  <button className="btn btn-ghost text-red-300" disabled={!notes[s.id]} onClick={() => review(s.id, "rejected", notes[s.id])}>Ablehnen</button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 font-serif text-xl">Meldungen ({reports.length})</h2>
        {reports.length === 0 && <p className="card p-6 text-center text-muted">Keine Meldungen.</p>}
        <ul className="space-y-2">
          {reports.map((r) => {
            const urgent = /Minderjährig|Zwang/.test(r.reason);
            return (
              <li key={r.id} className={cn("card p-4 text-sm", urgent && "border-red-500/60")}>
                {urgent && <span className="chip mb-2 !bg-red-600 text-white">PRIORITÄT</span>}
                <div><b>{getProfile(r.profileId)?.displayName}</b> – {r.reason}</div>
                {r.details && <p className="mt-1 text-muted">{r.details}</p>}
                <p className="mt-1 text-[11px] text-muted">{new Date(r.at).toLocaleString("de-DE")}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
