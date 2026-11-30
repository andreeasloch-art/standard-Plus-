"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import { AUTH_MODE, signIn, verifySecondFactor } from "@/lib/auth";
import { PasswordField } from "@/components/auth/PasswordField";
import { safeNext } from "@/lib/utils";

export default function Page() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [step, setStep] = useState<"password" | "mfa">("password");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const r = step === "password" ? await signIn(email, password, remember) : await verifySecondFactor(code);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (r.mfaRequired) {
      setPassword("");
      return setStep("mfa");
    }
    router.push(next);
  };

  return (
    <form onSubmit={submit} className="card mx-auto mt-6 max-w-sm space-y-4 p-6" noValidate={false}>
      <h1 className="font-serif text-3xl">{step === "password" ? "Anmelden" : "Bestätigungscode"}</h1>
      {params.get("bestaetigt") && <p className="rounded-xl bg-online/10 p-3 text-sm text-emerald-700">E-Mail bestätigt. Du kannst dich jetzt anmelden.</p>}
      {params.get("abgemeldet") === "inaktiv" && <p className="rounded-xl bg-base-2 p-3 text-sm">Du wurdest nach 30 Minuten ohne Aktivität automatisch abgemeldet.</p>}

      {step === "password" ? (
        <>
          <div>
            <label className="label" htmlFor="e">E-Mail</label>
            <input id="e" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          </div>
          <PasswordField id="p" label="Passwort" value={password} onChange={setPassword} />
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-magenta" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Angemeldet bleiben
            </label>
            <Link href="/passwort-vergessen" className="text-magenta">Passwort vergessen?</Link>
          </div>
          {remember && <p className="-mt-2 text-xs text-muted">Nur auf deinem eigenen Gerät. Auf fremden Geräten wirst du beim Schließen des Browsers abgemeldet.</p>}
        </>
      ) : (
        <>
          <p className="flex items-start gap-2 text-sm text-muted"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-magenta" /> Dein Konto ist mit Zwei-Faktor geschützt. Gib den 6-stelligen Code aus deiner Authenticator-App ein oder einen Wiederherstellungscode.</p>
          <div>
            <label className="label" htmlFor="code">Code</label>
            <input id="code" className="input text-center font-mono text-2xl tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code" maxLength={9} autoFocus required value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
        </>
      )}

      {error && <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"><Lock className="mt-0.5 h-4 w-4 shrink-0" /> {error}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Prüfe …" : step === "password" ? "Anmelden" : "Bestätigen"}</button>
      {step === "mfa" && <button type="button" className="w-full text-sm text-muted" onClick={() => { setStep("password"); setCode(""); setError(""); }}>Zurück</button>}
      <p className="text-center text-sm text-muted">
        Neu hier? <Link href="/registrieren" className="text-magenta">Registrieren</Link>
      </p>
      <p className="flex items-start gap-1.5 border-t border-line pt-3 text-[11px] leading-snug text-muted">
        <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {AUTH_MODE === "demo"
          ? "Demo-Modus: Konten liegen nur auf diesem Gerät, Passwörter werden als PBKDF2-Hash gespeichert. Nach 5 Fehlversuchen wird die Anmeldung gesperrt."
          : "Verschlüsselte Verbindung. Nach mehreren Fehlversuchen wird die Anmeldung vorübergehend gesperrt."}
      </p>
    </form>
  );
}
