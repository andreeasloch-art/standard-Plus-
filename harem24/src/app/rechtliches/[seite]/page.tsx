import Link from "next/link";
import { notFound } from "next/navigation";

const PAGES: Record<string, { title: string; body: string[] }> = {
  sicherheit: {
    title: "Sicherheit & Schutz",
    body: [
      "Jede Anbieterin und jeder Anbieter wird vor Freischaltung per Ausweis, Selfie-Video (Liveness) und – bei sexuellen Dienstleistungen – Anmeldebescheinigung nach ProstSchG geprüft.",
      "Jede Person, die in Inhalten auftaucht, muss selbst verifiziert sein und eine Einverständniserklärung abgeben.",
      "Es gibt keine Fake-Profile und keine Bots oder Moderator:innen, die sich als echte Personen ausgeben.",
      "Auf jedem Profil und in jedem Chat gibt es einen Melde-Button. Hinweise auf Zwang, Menschenhandel oder Minderjährigkeit werden mit höchster Priorität bearbeitet.",
      "Hilfe: Polizei 110 · Hilfetelefon Gewalt gegen Frauen 116 016 (24/7, anonym) · KOK e.V. – Bundesweiter Koordinierungskreis gegen Menschenhandel.",
    ],
  },
  agb: { title: "AGB", body: ["Platzhalter – die AGB werden vor dem Launch anwaltlich erstellt."] },
  datenschutz: {
    title: "Datenschutz",
    body: [
      "Platzhalter – die Datenschutzerklärung wird vor dem Launch anwaltlich erstellt.",
      "Grundsätze: Datensparsamkeit, Inkognito-Modus, diskrete Abrechnung, Löschung auf Anfrage (Art. 17 DSGVO), KYC-Daten getrennt und verschlüsselt.",
    ],
  },
  impressum: { title: "Impressum", body: ["Platzhalter – Anbieterkennzeichnung nach § 5 DDG."] },
};

export default async function LegalPage({ params }: { params: Promise<{ seite: string }> }) {
  const { seite } = await params;
  const page = PAGES[seite];
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-2xl space-y-4 py-6">
      <h1 className="font-serif text-4xl">{page.title}</h1>
      {page.body.map((p, i) => (
        <p key={i} className="leading-relaxed text-white/85">{p}</p>
      ))}
      <Link href="/" className="btn btn-ghost">← Startseite</Link>
    </article>
  );
}
