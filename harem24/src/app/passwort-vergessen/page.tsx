"use client";

import Link from "next/link";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { requestPasswordReset } from "@/lib/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<null | { demo: boolean }>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setSent(await requestPasswordReset(email));
    setBusy(false);
  };

  if (sent)
    return (
      <div className="card mx-auto mt-6 max-w-sm space-y-3 p-6 text-center">
        <MailCheck className="mx-auto h-10 w-10 text-magenta" />
        <h1 className="font-serif text-2xl">Schau in dein Postfach</h1>
        {/* Gleiche Antwort für jede Adresse: verrät nicht, ob ein Konto existiert */}
        <p className="text-sm text-muted">Falls es ein Konto mit <b>{email}</b> gibt, haben wir einen Link zum Zurücksetzen geschickt. Er ist 1 Stunde gültig und funktioniert nur einmal.</p>
        {sent.demo && <p className="rounded-xl bg-base-2 p-3 text-xs text-muted">Demo-Modus: Es werden keine E-Mails verschickt. Mit Supabase und E-Mail-Versand funktioniert dieser Schritt automatisch.</p>}
        <Link href="/anmelden" className="btn btn-ghost">Zur Anmeldung</Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="card mx-auto mt-6 max-w-sm space-y-4 p-6">
      <h1 className="font-serif text-3xl">Passwort vergessen</h1>
      <p className="text-sm text-muted">Gib die E-Mail deines Kontos ein. Du bekommst einen Link, mit dem du ein neues Passwort festlegst. Alle anderen Geräte werden danach abgemeldet.</p>
      <div>
        <label className="label" htmlFor="e">E-Mail</label>
        <input id="e" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      <button className="btn btn-primary w-full" disabled={busy}>Link anfordern</button>
      <p className="text-center text-sm"><Link href="/anmelden" className="text-magenta">Zurück zur Anmeldung</Link></p>
    </form>
  );
}
