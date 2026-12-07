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
  // Ausweis & Selfie nur nach Zweckangabe; jeder Zugriff landet im Sicherheitsprotokoll der Anbieterin
  const [kycReason, setKycReason] = useState<Record<string, string>>({});
  const [kycOpen, setKycOpen] = useState<Record<string, boolean>>({});
  const openKyc = (subId: string, userId: string) => {
    const st = useStore.getState();
    const owner = st.accounts.find((a) => a.user.id === userId);
    if (owner) st.logSecurity(owner.id, "kyc_viewed");
    setKycOpen((o) => ({ ...o, [subId]: true }));
  };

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
              {s.idFront?.startsWith("blob:") && !kycOpen[s.id] && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-base-2 p-3 text-xs">
                  <input className="input max-w-xs bg-white" placeholder="Zweck, z. B. Erstprüfung Ausweis" value={kycReason[s.id] ?? ""} onChange={(e) => setKycReason({ ...kycReason, [s.id]: e.target.value.slice(0, 200) })} />
                  <button className="btn btn-ghost !py-1.5 text-xs" disabled={(kycReason[s.id] ?? "").trim().length < 5} onClick={() => openKyc(s.id, s.userId)}>Unterlagen ansehen (wird protokolliert)</button>
                </div>
              )}
              {s.idFront?.startsWith("blob:") && kycOpen[s.id] && (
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

      <ModerationExtras />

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
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="text-[11px] text-muted">{new Date(r.at).toLocaleString("de-DE")}</p>
                  {r.done ? (
                    <span className="chip text-emerald-700">erledigt</span>
                  ) : (
                    <button className="btn btn-ghost !py-1 text-xs" onClick={() => useStore.setState((st) => ({ reports: st.reports.map((x) => (x.id === r.id ? { ...x, done: true } : x)) }))}>Als erledigt markieren</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/** Foto-Echtheit bestätigen und Warnliste prüfen (Vier-Augen-Prinzip in Produktion) */
function ModerationExtras() {
  const provider = useStore((s) => s.provider);
  const user = useStore((s) => s.user);
  // Rohdaten auswählen und erst danach filtern – ein Filter im Selektor erzeugt bei jedem Render
  // eine neue Liste und damit eine Endlosschleife (React-Fehler #185)
  const allEntries = useStore((s) => s.blacklist);
  const blacklist = allEntries.filter((b) => !b.example);
  const setProvider = useStore((s) => s.setProvider);
  const content = useStore((s) => s.myContent);
  const pendingPhoto = !!provider.photoCheckSubmittedAt && (!provider.photosVerifiedAt || new Date(provider.photoCheckSubmittedAt) > new Date(provider.photosVerifiedAt));
  const setEntry = (id: string, status: "freigegeben" | "abgelehnt") => useStore.setState((st) => ({ blacklist: st.blacklist.map((b) => (b.id === id ? { ...b, status } : b)) }));
  return (
    <>
      <section>
        <h2 className="mb-3 font-serif text-xl">Foto-Echtheit ({pendingPhoto ? 1 : 0})</h2>
        {pendingPhoto ? (
          <article className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span><b>{user?.username}</b> · Echtheits-Selfie vom {new Date(provider.photoCheckSubmittedAt!).toLocaleString("de-DE")}<br /><span className="text-xs text-muted">Selfie mit den Profilfotos vergleichen (Gesicht, Tattoos, Statur). Selfie wird nach der Prüfung gelöscht.</span></span>
            <span className="flex gap-2">
              <button className="btn btn-primary" onClick={() => setProvider({ photosVerifiedAt: new Date().toISOString() })}>Fotos bestätigen</button>
              <button className="btn btn-ghost text-red-600" onClick={() => setProvider({ photoCheckSubmittedAt: undefined })}>Ablehnen</button>
            </span>
          </article>
        ) : (
          <p className="card p-6 text-center text-muted">Keine offenen Foto-Prüfungen.</p>
        )}
      </section>
      <section>
        <h2 className="mb-3 font-serif text-xl">Inhalte ({content.filter((c) => c.status === "in_pruefung").length} offen)</h2>
        {content.filter((c) => c.status === "in_pruefung").length === 0 ? (
          <p className="card p-6 text-center text-muted">Keine Inhalte in Prüfung.</p>
        ) : (
          <ul className="space-y-2">
            {content.filter((c) => c.status === "in_pruefung").map((c) => (
              <li key={c.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                <span><b>{c.title}</b> · {c.kind === "video" ? "Video" : "Foto"} · {c.visibility === "public" ? "öffentlich" : c.visibility === "abo" ? "Abo" : "PPV"}{c.withCoPerformer ? " · mit weiterer Person (Einverständnis prüfen)" : ""}</span>
                <span className="flex gap-2">
                  <button className="btn btn-primary !py-1.5 text-xs" onClick={() => useStore.setState((st) => ({ myContent: st.myContent.map((x) => (x.id === c.id ? { ...x, status: "freigegeben" as const } : x)) }))}>Freigeben</button>
                  <button className="btn btn-ghost !py-1.5 text-xs text-red-600" onClick={() => useStore.setState((st) => ({ myContent: st.myContent.filter((x) => x.id !== c.id) }))}>Ablehnen & löschen</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-3 font-serif text-xl">Warnliste ({blacklist.filter((b) => b.status === "in_pruefung").length} offen)</h2>
        {blacklist.length === 0 && <p className="card p-6 text-center text-muted">Keine Einträge.</p>}
        <ul className="space-y-2">
          {blacklist.map((b) => (
            <li key={b.id} className="card p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span><b>{b.client}</b> – {b.reason}</span>
                <span className={cn("chip", b.status === "freigegeben" && "text-emerald-700", b.status === "abgelehnt" && "text-red-600")}>{b.status === "in_pruefung" ? "in Prüfung" : b.status}</span>
              </div>
              <p className="mt-1 text-muted">{b.details}</p>
              {b.objection && <p className="mt-1 rounded-lg bg-base-2 p-2 text-xs"><b>Widerspruch der betroffenen Person:</b> {b.objection}</p>}
              {(b.status === "in_pruefung" || b.status === "widersprochen") && (
                <div className="mt-2 flex gap-2">
                  <button className="btn btn-primary !py-1.5 text-xs" onClick={() => setEntry(b.id, "freigegeben")}>Freigeben (sichtbar für verifizierte Anbieter:innen, 12 Monate)</button>
                  <button className="btn btn-ghost !py-1.5 text-xs" onClick={() => setEntry(b.id, "abgelehnt")}>Ablehnen</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
