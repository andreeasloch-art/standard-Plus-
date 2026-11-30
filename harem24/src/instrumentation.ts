/** Läuft einmal beim Serverstart */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { checkConfig } = await import("./lib/env");
  const r = checkConfig();
  if (r.missing.length) {
    console.error(`\n✖ Harem24 kann im Produktionsmodus nicht starten. Es fehlen:\n  - ${r.missing.join("\n  - ")}\n  (siehe .env.example und README → „Livegang“)\n`);
    process.exit(1);
  }
  console.log(`✓ Harem24 startet im ${r.mode === "demo" ? "Demo" : "Produktions"}-Modus`);
  for (const w of r.warnings) console.warn(`  ! ${w}`);
}
