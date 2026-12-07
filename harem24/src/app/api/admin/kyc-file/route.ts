import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { clientIp, rateLimit, readJson, sameOrigin } from "@/lib/server/guard";
import { getSupabaseServer } from "@/lib/supabase/server";

/**
 * Ausweis-/Selfie-/ProstSchG-Datei für die Moderation.
 * Ablauf: Sitzung der Moderatorin → log_kyc_access (prüft Staff-Rolle + 2FA, protokolliert Zweck) →
 * erst dann eine 60 Sekunden gültige signierte URL. Direkter Bucket-Zugriff ist in der DB gesperrt (0008).
 */
const FILES = ["id_front", "id_back", "selfie_video", "prostschg"] as const;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Ungültige Herkunft" }, { status: 403 });
  if (!rateLimit(`kyc:${clientIp(req)}`, 30, 60_000)) return NextResponse.json({ error: "Zu viele Anfragen" }, { status: 429 });
  const body = await readJson<{ verificationId?: string; file?: string; reason?: string }>(req, 1024);
  const reason = body?.reason?.trim() ?? "";
  if (!body?.verificationId || !/^[0-9a-f-]{36}$/i.test(body.verificationId) || !FILES.includes(body.file as (typeof FILES)[number]) || reason.length < 5 || reason.length > 200)
    return NextResponse.json({ error: "Ungültig" }, { status: 400 });

  const sb = await getSupabaseServer();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!sb || !url || !service) return NextResponse.json({ error: "Nicht konfiguriert" }, { status: 503 });

  const { data: path, error } = await sb.rpc("log_kyc_access", { p_verification: body.verificationId, p_file: body.file, p_reason: reason });
  if (error || typeof path !== "string") return NextResponse.json({ error: "Kein Zugriff" }, { status: 403 });

  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data } = await admin.storage.from("kyc").createSignedUrl(path, 60);
  if (!data?.signedUrl) return NextResponse.json({ error: "Datei nicht gefunden" }, { status: 404 });
  return NextResponse.json({ url: data.signedUrl }, { headers: { "Cache-Control": "no-store" } });
}
