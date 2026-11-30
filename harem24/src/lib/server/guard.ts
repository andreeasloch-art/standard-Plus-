import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase/server";

/**
 * Schutz für API-Routen:
 * – Same-Origin-Prüfung (CSRF): POST nur von der eigenen Seite
 * – Rate-Limit pro IP und Route (im Speicher; bei mehreren Instanzen → Upstash/Redis)
 * – mit Supabase: gültige Sitzung erforderlich
 */
export function clientIp(req: Request) {
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const buckets = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    if (buckets.size > 10_000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return true;
  }
  b.n++;
  return b.n <= limit;
}

export async function readJson<T>(req: Request, maxBytes = 16_384): Promise<T | null> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return null;
  const text = await req.text().catch(() => "");
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

type Guarded = { ok: true; userId: string | null } | { ok: false; res: NextResponse };

/** Gemeinsame Prüfung für POST-Routen der App */
export async function guardPost(req: Request, route: string, limit = 30, windowMs = 60_000): Promise<Guarded> {
  if (!sameOrigin(req)) return { ok: false, res: NextResponse.json({ error: "Ungültige Herkunft" }, { status: 403 }) };
  if (!rateLimit(`${route}:${clientIp(req)}`, limit, windowMs))
    return { ok: false, res: NextResponse.json({ error: "Zu viele Anfragen. Bitte kurz warten." }, { status: 429, headers: { "Retry-After": String(Math.ceil(windowMs / 1000)) } }) };
  const sb = await getSupabaseServer();
  if (!sb) return { ok: true, userId: null }; // Demo-Modus
  const { data } = await sb.auth.getUser();
  if (!data.user) return { ok: false, res: NextResponse.json({ error: "Bitte anmelden" }, { status: 401 }) };
  return { ok: true, userId: data.user.id };
}

/* ───────────── Webhook-Signaturen ───────────── */
export function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a.toLowerCase(), "utf8");
  const y = Buffer.from(b.toLowerCase(), "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Verotel FlexPay: SHA-256 über "Schlüssel:k1=v1:k2=v2…" (alphabetisch, ohne signature) */
export function verotelSignature(params: URLSearchParams, key: string) {
  const parts = [...params.entries()].filter(([k]) => k !== "signature").sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${v}`);
  return createHash("sha256").update([key, ...parts].join(":"), "utf8").digest("hex");
}

/** Allgemein (z. B. eigener Proxy, Segpay-Postback mit Shared Secret): HMAC-SHA-256 über den Rohtext */
export const hmacSha256 = (body: string, secret: string) => createHmac("sha256", secret).update(body, "utf8").digest("hex");

/** IPv4 in CIDR-Netz? (CCBill signiert Webhooks nicht – Absender-IP wird geprüft) */
export function ipInCidr(ip: string, cidr: string) {
  const [net, bits] = cidr.split("/");
  const toInt = (s: string) => s.split(".").reduce((a, o) => (a << 8) + Number(o), 0) >>> 0;
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return false;
  const mask = bits === "0" ? 0 : (~0 << (32 - Number(bits))) >>> 0;
  return (toInt(ip) & mask) === (toInt(net) & mask);
}
