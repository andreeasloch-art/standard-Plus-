"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Eye, EyeOff, Heart, Sparkles } from "lucide-react";
import { CITIES } from "@/lib/config";
import { useStore } from "@/lib/store";
import type { Gender, Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getSupabaseBrowser } from "@/lib/supabase/client";

function ageFrom(birthdate: string) {
  const b = new Date(birthdate);
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}

export default function Page() {
  return (
    <Suspense>
      <Register />
    </Suspense>
  );
}

function Register() {
  const router = useRouter();
  const params = useSearchParams();
  const register = useStore((s) => s.register);
  const [roles, setRoles] = useState<Role[]>(params.get("rolle") === "anbieter" ? ["anbieter"] : ["kunde"]);
  const [form, setForm] = useState({ username: "", email: "", password: "", birthdate: "", city: "Berlin", gender: "frau" as Gender });
  const [agb, setAgb] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const toggleRole = (r: Role) =>
    setRoles((cur) => (cur.includes(r) ? (cur.length > 1 ? cur.filter((x) => x !== r) : cur) : [...cur, r]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.birthdate || ageFrom(form.birthdate) < 18) return setError("Du musst mindestens 18 Jahre alt sein.");
    if (form.password.length < 10) return setError("Passwort: mindestens 10 Zeichen.");
    if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(form.username)) return setError("Benutzername: 3–20 Zeichen, nur Buchstaben, Zahlen, _ . -");
    if (!agb) return setError("Bitte AGB und Datenschutzerklärung akzeptieren.");
    setBusy(true);
    const sb = getSupabaseBrowser();
    if (sb) {
      const { error: err } = await sb.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { username: form.username, roles, birthdate: form.birthdate, city: form.city, gender: form.gender } },
      });
      if (err) {
        setBusy(false);
        return setError(err.message);
      }
    }
    register({ username: form.username, email: form.email, roles, birthdate: form.birthdate, city: form.city, gender: form.gender });
    router.push(roles.includes("anbieter") ? "/verifizierung" : "/entdecken");
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 py-6 md:grid-cols-2">
      <div className="hidden flex-col justify-center md:flex">
        <h1 className="font-serif text-5xl leading-tight">
          Willkommen bei <span className="italic text-magenta">Harem24</span>
        </h1>
        <p className="mt-4 text-muted">Ein Account – beide Seiten. Buche, chatte und entdecke als Kund:in, oder verdiene als Anbieter:in mit Escort, Cam und Content.</p>
        <ul className="mt-6 space-y-3 text-sm">
          <li>✦ 100 % verifizierte Anbieter:innen</li>
          <li>✦ Diskrete Abrechnung & Inkognito-Modus</li>
          <li>✦ Volle Kontrolle über Preise, Grenzen & Inhalte</li>
        </ul>
      </div>

      <form onSubmit={submit} className="card space-y-4 p-6">
        <h2 className="font-serif text-2xl md:hidden">Registrieren</h2>
        <div>
          <span className="label">Ich möchte … (beides möglich)</span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { r: "kunde", t: "Entdecken & buchen", d: "Kund:in / Mitglied", I: Heart },
                { r: "anbieter", t: "Anbieten & verdienen", d: "Escort, Model, Creator", I: Sparkles },
              ] as const
            ).map(({ r, t, d, I }) => (
              <button
                type="button"
                key={r}
                onClick={() => toggleRole(r)}
                className={cn(
                  "rounded-2xl border p-3 text-left transition",
                  roles.includes(r) ? (r === "anbieter" ? "border-gold bg-gold/10" : "border-magenta bg-magenta/10") : "border-line",
                )}
                aria-pressed={roles.includes(r)}
              >
                <I className={cn("h-5 w-5", r === "anbieter" ? "text-gold" : "text-magenta")} />
                <div className="mt-1 text-sm font-semibold">{t}</div>
                <div className="text-xs text-muted">{d}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="u">Benutzername</label>
            <input id="u" className="input" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoComplete="username" />
          </div>
          <div>
            <label className="label" htmlFor="g">Geschlecht</label>
            <select id="g" className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}>
              <option value="frau">Frau</option>
              <option value="mann">Mann</option>
              <option value="divers">Divers</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="e">E-Mail</label>
          <input id="e" type="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="p">Passwort</label>
          <div className="relative">
            <input id="p" type={showPw ? "text" : "password"} className="input pr-10" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted" onClick={() => setShowPw(!showPw)} aria-label="Passwort anzeigen">
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="b">Geburtsdatum</label>
            <input id="b" type="date" className="input" required value={form.birthdate} onChange={(e) => setForm({ ...form, birthdate: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="c">Stadt</label>
            <select id="c" className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <label className="flex items-start gap-2 text-xs text-muted">
          <input type="checkbox" className="mt-0.5 accent-magenta" checked={agb} onChange={(e) => setAgb(e.target.checked)} />
          <span>
            Ich bin volljährig und akzeptiere die <Link href="/rechtliches/agb" className="underline">AGB</Link> und die{" "}
            <Link href="/rechtliches/datenschutz" className="underline">Datenschutzerklärung</Link>.
          </span>
        </label>
        {roles.includes("anbieter") && (
          <p className="rounded-lg bg-gold/10 p-3 text-xs text-gold">
            Als Anbieter:in folgt im nächsten Schritt die Verifizierung (Ausweis, Selfie-Video, ggf. ProstSchG-Anmeldebescheinigung). Dein Profil ist erst nach Freigabe sichtbar.
          </p>
        )}
        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "…" : "Konto erstellen"}</button>
        <p className="text-center text-sm text-muted">
          Schon dabei? <Link href="/anmelden" className="text-magenta">Anmelden</Link>
        </p>
      </form>
    </div>
  );
}
