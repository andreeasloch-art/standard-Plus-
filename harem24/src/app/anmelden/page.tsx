"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useStore } from "@/lib/store";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export default function Page() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/";
  const login = useStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabaseBrowser();
    if (sb) {
      const { error: err } = await sb.auth.signInWithPassword({ email, password });
      if (err) return setError(err.message);
    }
    login(email);
    router.push(next.startsWith("/") ? next : "/");
  };

  return (
    <form onSubmit={submit} className="card mx-auto mt-6 max-w-sm space-y-4 p-6">
      <h1 className="font-serif text-3xl">Anmelden</h1>
      <div>
        <label className="label" htmlFor="e">E-Mail</label>
        <input id="e" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="p">Passwort</label>
        <input id="p" type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <button className="btn btn-primary w-full">Anmelden</button>
      <p className="text-center text-sm text-muted">
        Neu hier? <Link href="/registrieren" className="text-magenta">Registrieren</Link>
      </p>
    </form>
  );
}
