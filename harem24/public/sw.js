/* Harem24 Service Worker – nur statische Dateien (Design, Programm, Schriften) werden gespeichert.
   Seiten, Profile, Chats und API-Antworten bleiben bewusst NICHT auf dem Gerät (Diskretion). */
const CACHE = "h24-static-v1";
const OFFLINE = `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#fff;color:#2b2b2b;text-align:center"><div><h1 style="color:#a846a8">Keine Verbindung</h1><p>Bitte prüfe deine Internetverbindung.</p></div></body></html>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Programm- und Design-Dateien: aus dem Speicher, sonst laden und merken (Dateinamen enthalten Versionen)
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(req)) || fetch(req).then((res) => (res.ok && c.put(req, res.clone()), res))));
    return;
  }
  // Seiten: immer frisch vom Server; ohne Netz eine neutrale Hinweisseite (keine Inhalte)
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })));
  }
});
