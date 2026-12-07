/**
 * Baut eine eigenständige Vorschau der App als EINE HTML-Datei (ohne Server):
 *   node preview/build.mjs <ausgabe.html>
 * Hash-Routing statt Next-Router, API-Aufrufe werden lokal beantwortet (siehe entry.tsx).
 */
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const out = process.argv[2] ?? join(root, "preview", "harem24-vorschau.html");
// --artifact: nur Seiteninhalt (Grundgerüst stellt der Artefakt-Host), App bleibt immer hell
const artifact = process.argv.includes("--artifact");

const js = await build({
  entryPoints: [join(root, "preview/entry.tsx")],
  bundle: true,
  minify: true,
  charset: "ascii", // Nicht-ASCII als \u-Escapes: läuft auch, wenn die Seite ohne UTF-8-Angabe ausgeliefert wird
  write: false,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  tsconfig: join(root, "tsconfig.json"),
  alias: {
    "next/link": join(root, "preview/shims/link.tsx"),
    "next/navigation": join(root, "preview/shims/navigation.ts"),
  },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_DEMO_MODE": '"true"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL": '""',
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": '""',
    "process.env.NEXT_PUBLIC_ALLOW_INDEXING": '"false"',
    "process.env.NEXT_PUBLIC_SITE_URL": '"https://harem24.com"',
    // Auffangnetz: jede weitere Einstellung ist in der Vorschau leer statt „process is not defined“
    "process.env": "{}",
  },
  loader: { ".png": "dataurl" },
  logLevel: "warning",
});

const tmp = mkdtempSync(join(tmpdir(), "h24css-"));
execFileSync(join(root, "node_modules/.bin/tailwindcss"), ["-i", join(root, "src/app/globals.css"), "-o", join(tmp, "out.css"), "--minify"], { cwd: root, stdio: "inherit" });
let css = readFileSync(join(tmp, "out.css"), "utf8");
// Dunkle Tokens nur für Bild-Overlays, nie für die ganze Seite (Host kann data-theme am Wurzelelement setzen)
css = css.replace(/\[data-theme=("?)dark\1\]/g, ':not(:root)[data-theme="dark"]');
const iconData = "data:image/png;base64," + readFileSync(join(root, "src/app/icon.png")).toString("base64");
const code = js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
// Sicherung: im Browser gibt es kein „process“ – übrig gebliebene Zugriffe würden die Vorschau leer lassen
const leftover = code.match(/\bprocess\.(env|argv|cwd)\b[^;]{0,60}/g)?.filter((m) => !/typeof process/.test(m));
if (leftover?.length) {
  console.error("✖ Vorschau abgebrochen – Zugriffe auf process im Browser-Code:\n  " + [...new Set(leftover)].slice(0, 10).join("\n  "));
  process.exit(1);
}

const html = `<!doctype html>
<html lang="de" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#FFFFFF" />
<title>Harem24 Vorschau</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,600;1,400&display=swap" />
<style>:root{--font-inter:"Inter";--font-playfair:"Playfair Display"}html,body{background:#ffffff}</style>
<style>${css}</style>
</head>
<body class="antialiased min-h-dvh">
<div id="root"></div>
<script>${code}</script>
</body>
</html>`;
const fragment = `<title>Harem24 Vorschau</title>
<meta name="theme-color" content="#FFFFFF" />
<link rel="icon" href="${iconData}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,600;1,400&display=swap" />
<style>:root{--font-inter:"Inter",ui-sans-serif,system-ui,sans-serif;--font-playfair:"Playfair Display",Georgia,serif;color-scheme:light}html,body{background:#ffffff;color:#2b2b2b}</style>
<style>${css}</style>
<div id="root"></div>
<script>${code}</script>
`;
writeFileSync(out, artifact ? fragment : html);
console.log(`Vorschau geschrieben: ${out} (${(html.length / 1024).toFixed(0)} KB)`);
