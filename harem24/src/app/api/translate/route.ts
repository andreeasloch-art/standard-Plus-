import { NextResponse } from "next/server";
import { guardPost, readJson } from "@/lib/server/guard";

/**
 * Automatische Chat-Übersetzung (DeepL). Ohne DEEPL_API_KEY: { available: false } –
 * die Oberfläche zeigt dann einen Hinweis statt einer erfundenen Übersetzung.
 */
export async function POST(req: Request) {
  const g = await guardPost(req, "translate", 60);
  if (!g.ok) return g.res;
  const body = await readJson<{ text?: string; target?: string }>(req);
  const text = body?.text?.slice(0, 2000);
  const target = (body?.target ?? "DE").toUpperCase();
  if (!text || !/^[A-Z]{2}(-[A-Z]{2})?$/.test(target)) return NextResponse.json({ error: "Ungültige Anfrage" }, { status: 400 });
  const key = process.env.DEEPL_API_KEY;
  if (!key) return NextResponse.json({ available: false });
  const host = key.endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com";
  const res = await fetch(`${host}/v2/translate`, {
    method: "POST",
    headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ text: [text], target_lang: target }),
  });
  if (!res.ok) return NextResponse.json({ available: false, error: "Übersetzungsdienst nicht erreichbar" }, { status: 502 });
  const data = (await res.json()) as { translations: { text: string; detected_source_language: string }[] };
  const t = data.translations[0];
  return NextResponse.json({ available: true, text: t.text, source: t.detected_source_language });
}
