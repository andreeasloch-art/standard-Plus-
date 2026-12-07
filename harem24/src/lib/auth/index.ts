"use client";

/**
 * Anmeldung, Registrierung und Kontoschutz.
 * Mit NEXT_PUBLIC_SUPABASE_URL/ANON_KEY → Supabase Auth (bcrypt, E-Mail-Bestätigung, TOTP-MFA,
 * Rate-Limits und Sitzungen in httpOnly-Cookies; Server-Schutz in src/middleware.ts).
 * Ohne → Demo-Modus auf diesem Gerät mit denselben Regeln (PBKDF2, Sperre, TOTP).
 */
import { getSupabaseBrowser, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import { uid, useStore } from "@/lib/store";
import type { DemoAccount, Gender, Role, User } from "@/lib/types";
import { hashPassword, newRecoveryCodes, newTotpSecret, otpauthUri, sha256Hex, verifyPassword, verifyTotp } from "./crypto";
import { checkPassword } from "./password";
import { getCampaignCode, setCampaignCode } from "@/lib/campaign";

export const AUTH_MODE: "supabase" | "demo" = SUPABASE_CONFIGURED ? "supabase" : "demo";
const GENERIC = "E-Mail oder Passwort ist falsch.";
const st = () => useStore.getState();

export type SignUpInput = { email: string; password: string; username: string; roles: Role[]; birthdate: string; city: string; gender: Gender };
export type AuthResult = { ok: true; mfaRequired?: boolean; confirmEmail?: boolean } | { ok: false; error: string; lockedUntil?: string };

function lockMessage(until: string) {
  const min = Math.max(1, Math.ceil((new Date(until).getTime() - Date.now()) / 60_000));
  return `Zu viele Fehlversuche. Aus Sicherheitsgründen ist die Anmeldung für ${min} Minute${min === 1 ? "" : "n"} gesperrt.`;
}
function lockedFor(email: string) {
  const f = st().authFails[email];
  return f?.lockedUntil && new Date(f.lockedUntil).getTime() > Date.now() ? f.lockedUntil : undefined;
}

/* ───────────── Registrierung ───────────── */
export async function signUp(input: SignUpInput): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const pw = checkPassword(input.password, { email, username: input.username });
  if (!pw.ok) return { ok: false, error: `Passwort: ${pw.problems.join(", ")}.` };
  const sb = await getSupabaseBrowser();
  if (sb) {
    const { data, error } = await sb.auth.signUp({
      email,
      password: input.password,
      options: {
        emailRedirectTo: `${location.origin}/anmelden?bestaetigt=1`,
        // Rollen werden serverseitig (Trigger handle_new_user) auf kunde/anbieter begrenzt
        data: { username: input.username, roles: input.roles, birthdate: input.birthdate, city: input.city, gender: input.gender },
      },
    });
    if (error) return { ok: false, error: error.message };
    if (!data.session) return { ok: true, confirmEmail: true };
    st().startSession(data.user!.id, { remember: true, mfa: false, user: toUser(data.user!) });
    return { ok: true };
  }
  // Demo: gleiche E-Mail oder gleicher Name nicht doppelt
  if (st().accounts.some((a) => a.email === email)) return { ok: false, error: "Mit dieser E-Mail gibt es schon ein Konto. Bitte melde dich an." };
  if (st().accounts.some((a) => a.username.toLowerCase() === input.username.toLowerCase())) return { ok: false, error: "Dieser Benutzername ist vergeben." };
  const id = uid();
  const user: User = { id, username: input.username, email, roles: input.roles, gender: input.gender, birthdate: input.birthdate, city: input.city, premium: false, incognito: false, verification: "none" };
  const acc: DemoAccount = { id, email, username: input.username, pw: await hashPassword(input.password), createdAt: new Date().toISOString(), passwordChangedAt: new Date().toISOString(), user };
  st().createAccount(acc);
  st().startSession(id, { remember: false, mfa: false });
  const code = getCampaignCode();
  if (code) {
    useStore.setState((s) => ({ provider: { ...s.provider, campaigns: s.provider.campaigns.map((c) => (c.code === code ? { ...c, signups: c.signups + 1 } : c)) } }));
    void fetch("/api/campaign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, kind: "signup" }) }).catch(() => {});
    setCampaignCode(null);
  }
  return { ok: true };
}

/* ───────────── Anmeldung ───────────── */
let pending: { accountId: string; remember: boolean } | null = null;

export async function signIn(emailRaw: string, password: string, remember: boolean): Promise<AuthResult> {
  const email = emailRaw.trim().toLowerCase();
  const locked = lockedFor(email);
  if (locked) return { ok: false, error: lockMessage(locked), lockedUntil: locked };

  const sb = await getSupabaseBrowser();
  if (sb) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      const f = st().noteAuthFail(email);
      return { ok: false, error: f.lockedUntil ? lockMessage(f.lockedUntil) : error.message.includes("confirm") ? "Bitte bestätige zuerst deine E-Mail-Adresse." : GENERIC, lockedUntil: f.lockedUntil };
    }
    st().clearAuthFails(email);
    const aal = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal.data?.nextLevel === "aal2" && aal.data.currentLevel !== "aal2") {
      pending = { accountId: data.user.id, remember };
      return { ok: true, mfaRequired: true };
    }
    st().startSession(data.user.id, { remember, mfa: false, user: toUser(data.user) });
    return { ok: true };
  }

  const acc = st().accounts.find((a) => a.email === email);
  // Auch bei unbekannter E-Mail rechnen, damit die Antwortzeit nichts verrät
  const ok = acc ? await verifyPassword(password, acc.pw) : (await hashPassword(password), false);
  if (!ok) {
    const f = st().noteAuthFail(email);
    if (f.lockedUntil) return { ok: false, error: lockMessage(f.lockedUntil), lockedUntil: f.lockedUntil };
    return { ok: false, error: f.remaining <= 2 ? `${GENERIC} Noch ${f.remaining} Versuch${f.remaining === 1 ? "" : "e"} bis zur Sperre.` : GENERIC };
  }
  st().clearAuthFails(email);
  if (acc!.mfa) {
    pending = { accountId: acc!.id, remember };
    return { ok: true, mfaRequired: true };
  }
  st().startSession(acc!.id, { remember, mfa: false });
  return { ok: true };
}

/** Zweiter Schritt: 6-stelliger Code aus der Authenticator-App oder Wiederherstellungscode */
export async function verifySecondFactor(code: string): Promise<AuthResult> {
  if (!pending) return { ok: false, error: "Anmeldung abgelaufen. Bitte erneut anmelden." };
  const sb = await getSupabaseBrowser();
  if (sb) {
    const { data: factors } = await sb.auth.mfa.listFactors();
    const f = factors?.totp.find((x) => x.status === "verified");
    if (!f) return { ok: false, error: "Kein Zwei-Faktor-Gerät gefunden." };
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code: code.replace(/\s/g, "") });
    if (error) return { ok: false, error: "Code ungültig oder abgelaufen." };
    const { data } = await sb.auth.getUser();
    st().startSession(pending.accountId, { remember: pending.remember, mfa: true, user: toUser(data.user!) });
    pending = null;
    return { ok: true };
  }
  const acc = st().accounts.find((a) => a.id === pending!.accountId);
  if (!acc?.mfa) return { ok: false, error: "Konto nicht gefunden." };
  const lock = lockedFor(acc.email);
  if (lock) return { ok: false, error: lockMessage(lock) };
  let ok = await verifyTotp(acc.mfa.secret, code);
  if (!ok && /^[a-z0-9]{4}-?[a-z0-9]{4}$/i.test(code.trim())) {
    const c = code.trim().toLowerCase().replace(/^(.{4})-?(.{4})$/, "$1-$2");
    const h = await sha256Hex(c);
    if (acc.mfa.recovery.includes(h)) {
      ok = true;
      st().updateAccount(acc.id, { mfa: { ...acc.mfa, recovery: acc.mfa.recovery.filter((x) => x !== h) } }); // nur einmal gültig
      st().logSecurity(acc.id, "recovery_used");
    }
  }
  if (!ok) {
    const f = st().noteAuthFail(acc.email);
    return { ok: false, error: f.lockedUntil ? lockMessage(f.lockedUntil) : "Code ungültig oder abgelaufen." };
  }
  st().clearAuthFails(acc.email);
  st().startSession(acc.id, { remember: pending.remember, mfa: true });
  pending = null;
  return { ok: true };
}

/* ───────────── Zwei-Faktor einrichten / entfernen ───────────── */
export async function startMfaEnrollment(): Promise<{ secret: string; qr: string; factorId?: string } | { error: string }> {
  const sb = await getSupabaseBrowser();
  if (sb) {
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator" });
    if (error) return { error: error.message };
    return { secret: data.totp.secret, qr: data.totp.qr_code, factorId: data.id };
  }
  const u = st().user;
  if (!u) return { error: "Nicht angemeldet." };
  const secret = newTotpSecret();
  const QRCode = (await import("qrcode")).default; // nur beim Einrichten laden
  const qr = await QRCode.toDataURL(otpauthUri(secret, u.email), { margin: 1, width: 220, color: { dark: "#2b2b2b", light: "#ffffff" } });
  return { secret, qr };
}

export async function confirmMfaEnrollment(secret: string, code: string, factorId?: string): Promise<{ recovery?: string[]; error?: string }> {
  const sb = await getSupabaseBrowser();
  if (sb && factorId) {
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
    return error ? { error: "Code ungültig. Prüfe die Uhrzeit deines Handys." } : {};
  }
  if (!(await verifyTotp(secret, code))) return { error: "Code ungültig. Prüfe die Uhrzeit deines Handys." };
  const id = st().session?.accountId;
  if (!id) return { error: "Nicht angemeldet." };
  const recovery = newRecoveryCodes();
  st().updateAccount(id, { mfa: { secret, recovery: await Promise.all(recovery.map(sha256Hex)), enabledAt: new Date().toISOString() } });
  st().logSecurity(id, "mfa_enabled");
  useStore.setState((s) => (s.session ? { session: { ...s.session, mfa: true } } : {}));
  return { recovery };
}

export async function disableMfa(code: string): Promise<{ error?: string }> {
  const sb = await getSupabaseBrowser();
  if (sb) {
    const { data } = await sb.auth.mfa.listFactors();
    const f = data?.totp[0];
    if (!f) return {};
    const v = await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code });
    if (v.error) return { error: "Code ungültig." };
    const { error } = await sb.auth.mfa.unenroll({ factorId: f.id });
    return error ? { error: error.message } : {};
  }
  const acc = currentAccount();
  if (!acc?.mfa) return {};
  if (!(await verifyTotp(acc.mfa.secret, code))) return { error: "Code ungültig." };
  st().updateAccount(acc.id, { mfa: undefined });
  st().logSecurity(acc.id, "mfa_disabled");
  return {};
}

/* ───────────── Passwort ───────────── */
export async function changePassword(current: string, next: string): Promise<{ error?: string }> {
  const u = st().user;
  if (!u) return { error: "Nicht angemeldet." };
  const pw = checkPassword(next, { email: u.email, username: u.username });
  if (!pw.ok) return { error: `Neues Passwort: ${pw.problems.join(", ")}.` };
  if (current === next) return { error: "Das neue Passwort muss sich vom alten unterscheiden." };
  const sb = await getSupabaseBrowser();
  if (sb) {
    // Supabase verlangt bei „Secure password change“ eine frische Anmeldung → altes Passwort prüfen
    const re = await sb.auth.signInWithPassword({ email: u.email, password: current });
    if (re.error) return { error: "Aktuelles Passwort ist falsch." };
    const { error } = await sb.auth.updateUser({ password: next });
    if (error) return { error: error.message };
    await sb.auth.signOut({ scope: "others" }); // andere Geräte abmelden
    return {};
  }
  const acc = currentAccount();
  if (!acc || !(await verifyPassword(current, acc.pw))) return { error: "Aktuelles Passwort ist falsch." };
  st().updateAccount(acc.id, { pw: await hashPassword(next), passwordChangedAt: new Date().toISOString() });
  st().logSecurity(acc.id, "password_changed");
  return {};
}

/** Antwort ist immer gleich – verrät nicht, ob es die E-Mail gibt */
export async function requestPasswordReset(email: string): Promise<{ demo: boolean }> {
  const sb = await getSupabaseBrowser();
  if (sb) {
    await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${location.origin}/passwort-neu` });
    return { demo: false };
  }
  return { demo: true };
}

export async function setNewPasswordAfterReset(next: string): Promise<{ error?: string }> {
  const sb = await getSupabaseBrowser();
  if (!sb) return { error: "Im Demo-Modus werden keine E-Mails verschickt." };
  const { data } = await sb.auth.getUser();
  const pw = checkPassword(next, { email: data.user?.email });
  if (!pw.ok) return { error: `Passwort: ${pw.problems.join(", ")}.` };
  const { error } = await sb.auth.updateUser({ password: next });
  if (error) return { error: error.message };
  await sb.auth.signOut({ scope: "global" });
  return {};
}

/** Passwort bestätigen (vor Löschen, Export, Abschalten von 2FA) */
export async function confirmPassword(password: string) {
  const sb = await getSupabaseBrowser();
  const u = st().user;
  if (!u) return false;
  if (sb) return !(await sb.auth.signInWithPassword({ email: u.email, password })).error;
  const acc = currentAccount();
  if (!acc || lockedFor(acc.email)) return false;
  const ok = await verifyPassword(password, acc.pw);
  // Fehlversuche zählen auch hier – sonst ließe sich an einem offenen Gerät das Passwort durchprobieren
  if (!ok && st().noteAuthFail(acc.email).lockedUntil) await signOut();
  else if (ok) st().clearAuthFails(acc.email);
  return ok;
}

/* ───────────── Abmelden ───────────── */
export async function signOut(scope: "local" | "global" = "local") {
  await (await getSupabaseBrowser())?.auth.signOut({ scope });
  st().logout(scope === "global" ? "logout_all" : "logout");
}

export const currentAccount = () => {
  const id = st().session?.accountId;
  return id ? st().accounts.find((a) => a.id === id) : undefined;
};

function toUser(u: { id: string; email?: string; user_metadata?: Record<string, unknown> }): User {
  const m = u.user_metadata ?? {};
  const roles = (Array.isArray(m.roles) ? m.roles : ["kunde"]).filter((r): r is Role => r === "kunde" || r === "anbieter");
  return {
    id: u.id,
    email: u.email ?? "",
    username: String(m.username ?? u.email?.split("@")[0] ?? "mitglied"),
    roles: roles.length ? roles : ["kunde"],
    gender: (["frau", "mann", "divers", "paar"].includes(String(m.gender)) ? m.gender : "divers") as Gender,
    birthdate: String(m.birthdate ?? ""),
    city: String(m.city ?? ""),
    premium: false,
    incognito: false,
    verification: "none",
  };
}
