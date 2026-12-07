"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, EyeOff, History, KeyRound, LogOut, MonitorSmartphone, ShieldCheck, ShieldOff, Smartphone, Trash2 } from "lucide-react";
import { AUTH_MODE, changePassword, confirmMfaEnrollment, confirmPassword, currentAccount, disableMfa, signOut, startMfaEnrollment } from "@/lib/auth";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import { useStore } from "@/lib/store";
import type { SecurityEventKind } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PasswordField } from "../auth/PasswordField";

const EVENT_LABEL: Record<SecurityEventKind, string> = {
  registered: "Konto erstellt",
  login: "Angemeldet",
  login_failed: "Fehlgeschlagene Anmeldung",
  locked: "Anmeldung gesperrt (zu viele Fehlversuche)",
  logout: "Abgemeldet",
  timeout: "Automatisch abgemeldet (inaktiv)",
  logout_all: "Auf allen Geräten abgemeldet",
  password_changed: "Passwort geändert",
  mfa_enabled: "Zwei-Faktor aktiviert",
  mfa_disabled: "Zwei-Faktor deaktiviert",
  recovery_used: "Wiederherstellungscode benutzt",
  data_export: "Daten heruntergeladen",
  kyc_viewed: "Verifizierungsunterlagen von der Moderation angesehen",
  warning_objection: "Widerspruch gegen Warnhinweis eingelegt",
};
const WARN: SecurityEventKind[] = ["login_failed", "locked", "mfa_disabled", "recovery_used"];

export function SecurityPanel() {
  const session = useStore((s) => s.session);
  const accounts = useStore((s) => s.accounts); // für Re-Render nach 2FA-Änderung
  const log = useStore((s) => (s.session ? s.securityLog[s.session.accountId] : undefined));
  const acc = currentAccount();
  void accounts;
  if (!session) return null;
  return (
    <div className="card space-y-5 p-5" id="sicherheit">
      <h2 className="flex items-center gap-2 font-serif text-2xl"><ShieldCheck className="h-5 w-5 text-magenta" /> Sicherheit</h2>
      <TwoFactor enabled={!!acc?.mfa || session.mfa} recoveryLeft={acc?.mfa?.recovery.length} />
      <ChangePassword changedAt={acc?.passwordChangedAt} />
      <div className="rounded-2xl bg-base-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MonitorSmartphone className="h-5 w-5 text-violet" />
            <div>
              <b className="text-sm">Dieses Gerät · {session.device}</b>
              <p className="text-xs text-muted">
                angemeldet seit {new Date(session.startedAt).toLocaleString("de-DE")} · {session.remember ? "bleibt 30 Tage angemeldet" : "Abmeldung nach 30 min Inaktivität"}
                {session.mfa && " · mit Zwei-Faktor"}
              </p>
            </div>
          </div>
          <SignOutAll />
        </div>
      </div>
      {log && log.length > 0 && (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><History className="h-4 w-4 text-muted" /> Anmelde-Verlauf ({log.length})</summary>
          <ul className="mt-2 divide-y divide-line text-sm">
            {log.slice(0, 15).map((e) => (
              <li key={e.id} className="flex justify-between gap-3 py-1.5">
                <span className={cn(WARN.includes(e.kind) && "font-semibold text-red-600")}>{EVENT_LABEL[e.kind]}</span>
                <span className="shrink-0 text-xs text-muted">{e.device} · {new Date(e.at).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Etwas nicht von dir? Ändere sofort dein Passwort und melde dich überall ab.</p>
        </details>
      )}
    </div>
  );
}

function TwoFactor({ enabled, recoveryLeft }: { enabled: boolean; recoveryLeft?: number }) {
  const [setup, setSetup] = useState<null | { secret: string; qr: string; factorId?: string }>(null);
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [disabling, setDisabling] = useState(false);

  const start = async () => {
    setError("");
    const r = await startMfaEnrollment();
    if ("error" in r) return setError(r.error);
    setSetup(r);
  };
  const confirm = async () => {
    if (!setup) return;
    const r = await confirmMfaEnrollment(setup.secret, code.replace(/\s/g, ""), setup.factorId);
    if (r.error) return setError(r.error);
    setSetup(null);
    setCode("");
    setRecovery(r.recovery ?? []);
  };
  const off = async () => {
    const r = await disableMfa(code.replace(/\s/g, ""));
    if (r.error) return setError(r.error);
    setDisabling(false);
    setCode("");
  };

  const download = () => {
    const blob = new Blob([`Harem24 – Wiederherstellungscodes\nJeder Code funktioniert genau einmal.\n\n${recovery!.join("\n")}\n`], { type: "text/plain" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "harem24-wiederherstellungscodes.txt" });
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className={cn("rounded-2xl border p-4", enabled ? "border-online/40 bg-online/5" : "border-champagne/60 bg-champagne/10")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Smartphone className={cn("h-5 w-5", enabled ? "text-online" : "text-gold")} />
          <div>
            <b className="text-sm">Zwei-Faktor-Anmeldung {enabled ? "aktiv" : "aus"}</b>
            <p className="text-xs text-muted">
              {enabled
                ? `Ohne Code aus deiner Authenticator-App kommt niemand in dein Konto – auch nicht mit deinem Passwort.${recoveryLeft !== undefined ? ` ${recoveryLeft} Wiederherstellungscodes übrig.` : ""}`
                : "Empfohlen: Selbst wer dein Passwort kennt, kommt ohne dein Handy nicht hinein."}
            </p>
          </div>
        </div>
        {!setup && !recovery && (enabled ? (
          <button className="btn btn-ghost !py-2 text-sm" onClick={() => { setDisabling(!disabling); setError(""); }}><ShieldOff className="h-4 w-4" /> Deaktivieren</button>
        ) : (
          <button className="btn btn-primary !py-2 text-sm" onClick={start}>Jetzt einrichten</button>
        ))}
      </div>

      {setup && (
        <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr]">
          {/* Supabase liefert SVG-Markup oder eine data:-URL – immer als Bild einbinden, nie als HTML */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={setup.qr.startsWith("data:") ? setup.qr : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(setup.qr)}`} alt="QR-Code für die Authenticator-App" className="h-44 w-44 rounded-xl bg-white ring-1 ring-line" />
          <div className="space-y-2 text-sm">
            <ol className="list-decimal space-y-1 pl-4 text-ink/80">
              <li>Öffne Google Authenticator, Authy, 1Password o. Ä.</li>
              <li>QR-Code scannen – oder Schlüssel manuell eingeben:</li>
            </ol>
            <code className="block break-all rounded-lg bg-base-2 px-2 py-1 font-mono text-xs" data-testid="totp-secret">{setup.secret}</code>
            <label className="label !mt-3" htmlFor="mfa-code">3. Angezeigten Code eingeben</label>
            <div className="flex gap-2">
              <input id="mfa-code" className="input w-36 text-center font-mono tracking-widest" inputMode="numeric" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" />
              <button className="btn btn-primary" onClick={confirm}>Bestätigen</button>
              <button className="btn btn-ghost" onClick={() => setSetup(null)}>Abbrechen</button>
            </div>
          </div>
        </div>
      )}

      {recovery && recovery.length > 0 && (
        <div className="mt-4 rounded-xl bg-white p-4 ring-1 ring-line">
          <b className="text-sm">Deine Wiederherstellungscodes</b>
          <p className="text-xs text-muted">Falls du dein Handy verlierst. Jeder Code funktioniert einmal. Sie werden nur jetzt angezeigt – speichere sie sicher (z. B. im Passwort-Manager).</p>
          <ul className="mt-2 grid grid-cols-2 gap-1 font-mono text-sm sm:grid-cols-5" data-testid="recovery-codes">
            {recovery.map((c) => <li key={c} className="rounded bg-base-2 px-2 py-1 text-center">{c}</li>)}
          </ul>
          <div className="mt-3 flex gap-2">
            <button className="btn btn-ghost !py-2 text-sm" onClick={download}><Download className="h-4 w-4" /> Als Datei speichern</button>
            <button className="btn btn-primary !py-2 text-sm" onClick={() => setRecovery(null)}>Habe ich gespeichert</button>
          </div>
        </div>
      )}

      {disabling && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input className="input w-36 text-center font-mono tracking-widest" placeholder="Code" inputMode="numeric" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} aria-label="Aktueller Code zum Deaktivieren" />
          <button className="btn btn-ghost text-red-600" onClick={off}>Zwei-Faktor ausschalten</button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

function ChangePassword({ changedAt }: { changedAt?: string }) {
  const user = useStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [pwned, setPwned] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwned) return setMsg({ ok: false, text: "Dieses Passwort ist aus Datenlecks bekannt." });
    const r = await changePassword(cur, next);
    if (r.error) return setMsg({ ok: false, text: r.error });
    setMsg({ ok: true, text: AUTH_MODE === "supabase" ? "Passwort geändert. Andere Geräte wurden abgemeldet." : "Passwort geändert." });
    setCur("");
    setNext("");
    setOpen(false);
  };
  return (
    <div className="rounded-2xl bg-base-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <KeyRound className="h-5 w-5 text-violet" />
          <div>
            <b className="text-sm">Passwort</b>
            <p className="text-xs text-muted">{changedAt ? `zuletzt geändert am ${new Date(changedAt).toLocaleDateString("de-DE")}` : "verschlüsselt gespeichert"}</p>
          </div>
        </div>
        <button className="btn btn-ghost !py-2 text-sm" onClick={() => { setOpen(!open); setMsg(null); }}>Ändern</button>
      </div>
      {open && (
        <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
          <PasswordField id="pw-cur" label="Aktuelles Passwort" value={cur} onChange={setCur} />
          <PasswordField id="pw-new" label="Neues Passwort" value={next} onChange={(v) => { setNext(v); setPwned(0); }} isNew ctx={{ email: user?.email, username: user?.username }} onPwned={setPwned} />
          <button className="btn btn-primary sm:col-span-2">Passwort speichern</button>
        </form>
      )}
      {msg && <p role="status" className={cn("mt-2 text-sm", msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</p>}
    </div>
  );
}

function SignOutAll() {
  const router = useRouter();
  return (
    <button
      className="btn btn-ghost !py-2 text-sm"
      onClick={async () => {
        if (!confirm("Auf allen Geräten abmelden? Du musst dich danach überall neu anmelden.")) return;
        await signOut("global");
        router.push("/anmelden");
      }}
    >
      <LogOut className="h-4 w-4" /> Überall abmelden
    </button>
  );
}

/* ───────────── Datenschutz ───────────── */
export function PrivacyPanel() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const updateUser = useStore((s) => s.updateUser);
  const [mode, setMode] = useState<null | "export" | "delete">(null);
  const [pw, setPw] = useState("");
  const [word, setWord] = useState("");
  const [error, setError] = useState("");
  if (!user) return null;
  const privacy = user.privacy ?? { hideOnline: false, hideFromSearchEngines: true, hideLastSeen: true };
  const toggle = (k: keyof typeof privacy) => updateUser({ privacy: { ...privacy, [k]: !privacy[k] } });

  const run = async () => {
    setError("");
    if (!(await confirmPassword(pw))) return setError("Passwort ist falsch.");
    const st = useStore.getState();
    const id = st.session!.accountId;
    if (mode === "export") {
      let data: unknown;
      const sb = await getSupabaseBrowser();
      if (sb) data = (await sb.rpc("export_my_data")).data;
      else {
        // Alles, was über dich gespeichert ist – ohne Passwort-Hash und 2FA-Schlüssel
        const { accounts, vaults, authFails, securityLog, session, ...rest } = st;
        void accounts; void vaults; void authFails; void session;
        data = {
          exportiert: new Date().toISOString(),
          hinweis: "Datenauskunft nach Art. 15 und Art. 20 DSGVO",
          konto: st.user,
          sicherheitsprotokoll: securityLog[id] ?? [],
          daten: Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== "function")),
        };
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `harem24-daten-${new Date().toISOString().slice(0, 10)}.json` });
      a.click();
      URL.revokeObjectURL(a.href);
      st.logSecurity(id, "data_export");
      setMode(null);
      setPw("");
      return;
    }
    if (word !== "LÖSCHEN") return setError("Bitte LÖSCHEN eintippen.");
    const sb = await getSupabaseBrowser();
    if (sb) {
      const { error: err } = await sb.rpc("delete_my_account");
      if (err) return setError(err.message);
      await sb.auth.signOut({ scope: "global" });
    }
    st.deleteAccount(id);
    router.push("/?konto=geloescht");
  };

  return (
    <div className="card space-y-4 p-5" id="datenschutz">
      <h2 className="flex items-center gap-2 font-serif text-2xl"><EyeOff className="h-5 w-5 text-magenta" /> Privatsphäre & Daten</h2>
      <div className="divide-y divide-line rounded-2xl bg-base-2 px-4">
        {(
          [
            ["hideOnline", "Online-Status verbergen", "Andere sehen nicht, ob du gerade online bist."],
            ["hideLastSeen", "„Zuletzt gesehen“ verbergen", "Kein Zeitstempel deiner letzten Aktivität in Chats."],
            ...(user.roles.includes("anbieter") ? [["hideFromSearchEngines", "Nicht in Google & Co. anzeigen", "Dein Profil ist nur für angemeldete, altersgeprüfte Mitglieder sichtbar."]] : []),
          ] as [keyof typeof privacy, string, string][]
        ).map(([k, t, d]) => (
          <label key={k} className="flex items-center justify-between gap-3 py-3">
            <span><b className="block text-sm">{t}</b><span className="text-xs text-muted">{d}</span></span>
            <input type="checkbox" role="switch" className="h-5 w-5 shrink-0 accent-magenta" checked={privacy[k]} onChange={() => toggle(k)} />
          </label>
        ))}
      </div>
      {!user.roles.includes("anbieter") && <WarningsAboutMe username={user.username} />}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-ghost" onClick={() => { setMode(mode === "export" ? null : "export"); setError(""); }}><Download className="h-4 w-4" /> Meine Daten herunterladen</button>
        <button className="btn btn-ghost text-red-600" onClick={() => { setMode(mode === "delete" ? null : "delete"); setError(""); }}><Trash2 className="h-4 w-4" /> Konto löschen</button>
      </div>
      {mode && (
        <div className={cn("space-y-3 rounded-2xl p-4", mode === "delete" ? "bg-red-50" : "bg-base-2")}>
          <p className="text-sm">
            {mode === "export"
              ? "Du bekommst alle über dich gespeicherten Daten als JSON-Datei (Art. 15 & 20 DSGVO)."
              : "Dein Konto, Profil, Chats, Favoriten und Medien werden gelöscht. Abrechnungsbelege bewahren wir wegen gesetzlicher Pflichten (§ 147 AO) anonymisiert bis zu 10 Jahre auf. Das kann nicht rückgängig gemacht werden."}
          </p>
          <PasswordField id="confirm-pw" label="Zur Bestätigung: dein Passwort" value={pw} onChange={setPw} />
          {mode === "delete" && (
            <div>
              <label className="label" htmlFor="del-word">Tippe LÖSCHEN</label>
              <input id="del-word" className="input" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
            </div>
          )}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button className={cn("btn", mode === "delete" ? "bg-red-600 text-white" : "btn-primary")} onClick={run}>
            {mode === "export" ? "Herunterladen" : "Konto endgültig löschen"}
          </button>
        </div>
      )}
    </div>
  );
}

/** Warnhinweise über die eigene Person (Art. 15 / Art. 21 DSGVO): einsehen und widersprechen – ohne zu erfahren, wer gemeldet hat */
function WarningsAboutMe({ username }: { username: string }) {
  const all = useStore((s) => s.blacklist);
  const object = useStore((s) => s.objectBlacklist);
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const mine = all.filter((b) => !b.example && b.client.toLowerCase() === username.toLowerCase());
  return (
    <div className="rounded-2xl bg-base-2 p-4 text-sm">
      <p className="font-semibold">Warnhinweise über dich</p>
      <p className="mt-0.5 text-xs text-muted">Verifizierte Anbieter:innen können nach Treffen sachliche Warnhinweise melden. Du siehst hier jeden Eintrag über dich und kannst widersprechen – der Eintrag wird dann sofort ausgeblendet, bis die Moderation neu entscheidet. Wer gemeldet hat, wird zum Schutz der Anbieter:innen nicht angezeigt.</p>
      {mine.length === 0 ? (
        <p className="mt-2 text-xs text-muted">Keine Einträge.</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {mine.map((b) => (
            <li key={b.id} className="rounded-xl bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b>{b.reason}</b>
                <span className="chip text-xs">{b.status === "in_pruefung" ? "in Prüfung" : b.status === "widersprochen" ? "widersprochen – ausgeblendet" : b.status}</span>
              </div>
              <p className="mt-1 text-ink/80">{b.details}</p>
              {(b.status === "in_pruefung" || b.status === "freigegeben") && (open === b.id ? (
                <div className="mt-2 space-y-2">
                  <textarea className="input min-h-16" maxLength={1000} placeholder="Deine Sicht (mind. 10 Zeichen)" value={text} onChange={(e) => setText(e.target.value)} />
                  <button className="btn btn-primary !py-1.5 text-xs" disabled={text.trim().length < 10} onClick={() => { object(b.id, text.trim()); setOpen(null); setText(""); }}>Widerspruch absenden</button>
                </div>
              ) : (
                <button className="mt-2 text-xs font-semibold text-magenta" onClick={() => setOpen(b.id)}>Widersprechen</button>
              ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
