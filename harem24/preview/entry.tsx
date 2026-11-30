import { createRoot } from "react-dom/client";
import { PreviewApp } from "./App";

/** Ohne Server: API-Aufrufe der App lokal beantworten (Demo-Zahlungen, keine Übersetzung) */
const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
  const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
  if (url.startsWith("/api/payments/checkout")) return json({ demoCredited: true });
  if (url.startsWith("/api/bookings/deposit")) return json({ demoAuthorized: true, authorizationId: `demo_${Date.now().toString(36)}` });
  if (url.startsWith("/api/translate")) return json({ available: false });
  if (url.startsWith("/api/")) return json({ error: "Nicht verfügbar in der Vorschau" });
  return realFetch(input, init);
};

createRoot(document.getElementById("root")!).render(<PreviewApp />);
