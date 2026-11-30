"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Crown, Inbox, EyeOff, LogOut, ShieldCheck, Trash2, Wallet } from "lucide-react";
import { useStore } from "@/lib/store";
import { getProfile } from "@/lib/demo-data";
import { getSupabaseBrowser } from "@/lib/supabase/client";

export default function AccountPage() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const updateUser = useStore((s) => s.updateUser);
  const logout = useStore((s) => s.logout);
  const blocked = useStore((s) => s.blocked);
  const unblock = useStore((s) => s.unblock);

  if (!user)
    return (
      <div className="card mx-auto mt-6 max-w-md space-y-3 p-6 text-center">
        <p>Du bist nicht angemeldet.</p>
        <div className="flex justify-center gap-2">
          <Link href="/anmelden" className="btn btn-ghost">Anmelden</Link>
          <Link href="/registrieren" className="btn btn-primary">Registrieren</Link>
        </div>
      </div>
    );

  const signOut = async () => {
    await getSupabaseBrowser()?.auth.signOut();
    logout();
    router.push("/");
  };

  const deleteData = () => {
    if (!confirm("Konto und alle Daten unwiderruflich löschen? (DSGVO Art. 17)")) return;
    // Produktion: POST /api/account/delete → Löschjob inkl. Storage; KYC-Daten nur nach gesetzlicher Aufbewahrungsfrist.
    localStorage.removeItem("harem24-demo");
    window.location.href = "/";
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="font-serif text-3xl">Mein Konto</h1>
      <div className="card p-5">
        <div className="text-lg font-semibold">{user.username}</div>
        <div className="text-sm text-muted">{user.email} · {user.city}</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {user.roles.map((r) => <span key={r} className="chip">{r === "kunde" ? "Kund:in" : "Anbieter:in"}</span>)}
          {user.verification === "approved" && <span className="chip text-sky-300">✓ Verifiziert</span>}
          {user.premium && <span className="chip text-gold">Premium</span>}
        </div>
      </div>

      <div className="card divide-y divide-line">
        <label className="flex items-center justify-between gap-3 p-4">
          <span className="flex items-center gap-3"><EyeOff className="h-5 w-5 text-violet-300" /><span><b>Inkognito-Modus</b><br /><span className="text-sm text-muted">Profilbesuche hinterlassen keine Spur („hat dein Profil angesehen“ entfällt).</span></span></span>
          <input type="checkbox" className="h-5 w-5 accent-magenta" checked={user.incognito} onChange={(e) => updateUser({ incognito: e.target.checked })} />
        </label>
        <div className="flex items-center justify-between gap-3 p-4">
          <span className="flex items-center gap-3"><Crown className="h-5 w-5 text-gold" /><span><b>Premium</b><br /><span className="text-sm text-muted">Werbefrei, Inkognito, Vorabzugang zu neuen Profilen.</span></span></span>
          <button className="btn btn-gold !py-2" disabled title="Abo-Abrechnung folgt mit dem Content-Shop">Bald</button>
        </div>
        <Link href="/buchungen" className="flex items-center gap-3 p-4 hover:bg-white/5"><CalendarDays className="h-5 w-5 text-magenta" /> Meine Buchungen</Link>
        <Link href="/anbieter/anfragen" className="flex items-center gap-3 p-4 hover:bg-white/5"><Inbox className="h-5 w-5 text-gold" /> Buchungsanfragen (Anbieter-Ansicht)</Link>
        <Link href="/wallet" className="flex items-center gap-3 p-4 hover:bg-white/5"><Wallet className="h-5 w-5 text-gold" /> Wallet & Transaktionen</Link>
        {user.roles.includes("anbieter") && (
          <Link href="/verifizierung" className="flex items-center gap-3 p-4 hover:bg-white/5"><ShieldCheck className="h-5 w-5 text-sky-300" /> Verifizierung ({user.verification})</Link>
        )}
        {!user.roles.includes("anbieter") && (
          <Link href="/verifizierung" className="flex items-center gap-3 p-4 hover:bg-white/5"><ShieldCheck className="h-5 w-5 text-gold" /> Auch als Anbieter:in starten</Link>
        )}
      </div>

      {blocked.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Blockiert</h2>
          {blocked.map((b) => (
            <div key={b} className="flex items-center justify-between py-1.5 text-sm">
              {getProfile(b)?.displayName ?? b}
              <button className="text-magenta" onClick={() => unblock(b)}>Aufheben</button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="btn btn-ghost" onClick={signOut}><LogOut className="h-4 w-4" /> Abmelden</button>
        <button className="btn btn-ghost text-red-300" onClick={deleteData}><Trash2 className="h-4 w-4" /> Konto & Daten löschen</button>
      </div>
    </div>
  );
}
