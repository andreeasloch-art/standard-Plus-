"use client";

import Link from "next/link";
import { useState } from "react";
import { AUTH_MODE, setNewPasswordAfterReset } from "@/lib/auth";
import { PasswordField } from "@/components/auth/PasswordField";

/** Ziel des Links aus der Reset-E-Mail (Supabase setzt eine kurzlebige Recovery-Sitzung) */
export default function NewPasswordPage() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [pwned, setPwned] = useState(0);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw !== pw2) return setError("Die Passwörter stimmen nicht überein.");
    if (pwned) return setError("Dieses Passwort ist aus Datenlecks bekannt. Bitte wähle ein anderes.");
    const r = await setNewPasswordAfterReset(pw);
    if (r.error) return setError(r.error);
    setDone(true);
  };

  if (done)
    return (
      <div className="card mx-auto mt-6 max-w-sm space-y-3 p-6 text-center">
        <h1 className="font-serif text-2xl">Passwort geändert</h1>
        <p className="text-sm text-muted">Aus Sicherheitsgründen wurdest du auf allen Geräten abgemeldet.</p>
        <Link href="/anmelden" className="btn btn-primary">Jetzt anmelden</Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="card mx-auto mt-6 max-w-sm space-y-4 p-6">
      <h1 className="font-serif text-3xl">Neues Passwort</h1>
      {AUTH_MODE === "demo" && <p className="rounded-xl bg-base-2 p-3 text-xs text-muted">Diese Seite öffnet sich über den Link aus der Reset-E-Mail. Im Demo-Modus werden keine E-Mails verschickt.</p>}
      <PasswordField id="n1" label="Neues Passwort" value={pw} onChange={(v) => { setPw(v); setPwned(0); }} isNew onPwned={setPwned} />
      <div>
        <label className="label" htmlFor="n2">Wiederholen</label>
        <input id="n2" type="password" className="input" required value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" />
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button className="btn btn-primary w-full">Speichern</button>
    </form>
  );
}
