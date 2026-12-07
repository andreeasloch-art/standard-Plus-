import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { clientIp, rateLimit, readJson, sameOrigin } from "@/lib/server/guard";

/**
 * Kampagnen-Zähler (Klick / Anmeldung). Anonym erlaubt, aber nur von der eigenen Seite,
 * mit Rate-Limit pro IP und nur über die Datenbankfunktion track_campaign (genau +1).
 * Es werden keine IP-Adressen oder Gerätedaten gespeichert – nur die Zahl.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Ungültige Herkunft" }, { status: 403 });
  if (!rateLimit(`campaign:${clientIp(req)}`, 10, 60 * 60_000)) return NextResponse.json({ ok: true, throttled: true });
  const body = await readJson<{ code?: string; kind?: string }>(req, 512);
  if (!body?.code || !/^[a-z0-9-]{3,24}$/.test(body.code) || !["click", "signup"].includes(body.kind ?? "")) return NextResponse.json({ error: "Ungültig" }, { status: 400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return NextResponse.json({ ok: true, demo: true });
  const admin = createClient(url, service, { auth: { persistSession: false } });
  await admin.rpc("track_campaign", { p_code: body.code, p_kind: body.kind });
  return NextResponse.json({ ok: true });
}
