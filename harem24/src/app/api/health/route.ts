import { NextResponse } from "next/server";
import { checkConfig } from "@/lib/env";

/** Für Uptime-Monitoring und Load-Balancer. Verrät keine Werte, nur ob etwas fehlt. */
export const dynamic = "force-dynamic";

export function GET() {
  const r = checkConfig();
  return NextResponse.json(
    { status: r.missing.length ? "misconfigured" : "ok", mode: r.mode, time: new Date().toISOString() },
    { status: r.missing.length ? 503 : 200, headers: { "Cache-Control": "no-store" } },
  );
}
