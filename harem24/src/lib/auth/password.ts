/**
 * Passwort-Regeln (angelehnt an NIST SP 800-63B / BSI):
 * Länge statt Zwangs-Sonderzeichen, keine häufigen Passwörter, nichts aus Name/E-Mail,
 * Abgleich mit bekannten Datenlecks (Have I Been Pwned, k-Anonymität).
 */

const COMMON = new Set([
  "123456789", "1234567890", "12345678910", "qwertzuiop", "qwertyuiop", "passwort123", "password123", "passwort1234", "password1234",
  "hallo12345", "iloveyou123", "abc1234567", "0123456789", "1q2w3e4r5t", "asdfghjkl1", "schatz12345", "geheim12345", "harem241234",
  "harem24harem24", "willkommen1", "letmein1234", "sommer2024!", "sommer2025!", "winter2025!", "fussball123", "bayern1234",
]);

export interface PasswordCheck {
  ok: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  problems: string[];
}

export function checkPassword(pw: string, ctx: { email?: string; username?: string } = {}): PasswordCheck {
  const problems: string[] = [];
  const lower = pw.toLowerCase();
  if (pw.length < 10) problems.push("mindestens 10 Zeichen");
  if (pw.length > 128) problems.push("höchstens 128 Zeichen");
  if (COMMON.has(lower) || /^(.)\1+$/.test(pw) || /^(0123456789|abcdefghij)/.test(lower)) problems.push("zu häufig bzw. zu einfach");
  const local = ctx.email?.split("@")[0]?.toLowerCase();
  if (local && local.length >= 4 && lower.includes(local)) problems.push("darf nicht deine E-Mail enthalten");
  if (ctx.username && ctx.username.length >= 4 && lower.includes(ctx.username.toLowerCase())) problems.push("darf nicht deinen Benutzernamen enthalten");
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  if (pw.length < 16 && classes < 3) problems.push("Groß-, Kleinbuchstaben, Zahl oder Sonderzeichen mischen (oder 16+ Zeichen)");
  const raw = Math.min(4, Math.floor(pw.length / 5) + classes - 2);
  const score = (problems.length ? Math.min(1, Math.max(0, raw)) : Math.max(2, raw)) as PasswordCheck["score"];
  return { ok: problems.length === 0, score, problems };
}

/**
 * Prüft gegen ~900 Mio. geleakte Passwörter. Es werden nur die ersten 5 Zeichen des
 * SHA-1-Hashes gesendet (k-Anonymität) – das Passwort verlässt das Gerät nie.
 * Gibt `null` zurück, wenn der Dienst nicht erreichbar ist (kein Blockieren der Anmeldung).
 */
export async function pwnedCount(pw: string, timeoutMs = 3500): Promise<number | null> {
  try {
    const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`https://api.pwnedpasswords.com/range/${hex.slice(0, 5)}`, { signal: ctrl.signal, headers: { "Add-Padding": "true" } });
    clearTimeout(t);
    if (!res.ok) return null;
    const line = (await res.text()).split("\n").find((l) => l.startsWith(hex.slice(5)));
    return line ? Number(line.split(":")[1]) || 0 : 0;
  } catch {
    return null;
  }
}

export const SCORE_LABEL = ["sehr schwach", "schwach", "ok", "gut", "stark"] as const;
