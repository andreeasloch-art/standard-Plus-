import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/** Seiten, die nur mit Anmeldung erreichbar sind */
const PROTECTED = ["/konto", "/wallet", "/chat", "/buchungen", "/anbieter", "/verifizierung", "/admin"];
const isProtected = (p: string) => PROTECTED.some((r) => p === r || p.startsWith(`${r}/`));

/**
 * Serverseitiger Zugriffsschutz (nur mit Supabase aktiv; im Demo-Modus gibt es keine Server-Sitzung).
 * – erneuert die Sitzung (httpOnly-, Secure-, SameSite=Lax-Cookies von @supabase/ssr)
 * – private Seiten nur mit gültiger Sitzung
 * – wer Zwei-Faktor eingerichtet hat, muss den Code eingegeben haben (aal2)
 * – /admin nur für Konten in `staff` (zusätzlich RLS in der Datenbank)
 */
export async function middleware(req: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.next();

  let res = NextResponse.next({ request: req });
  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, { ...options, httpOnly: true, secure: true, sameSite: "lax" }));
      },
    },
  });

  // getUser() prüft das Token beim Auth-Server (getSession() würde nur dem Cookie vertrauen)
  const { data } = await sb.auth.getUser();
  const path = req.nextUrl.pathname;

  if (!isProtected(path)) return res;

  const toLogin = () => {
    const u = req.nextUrl.clone();
    u.pathname = "/anmelden";
    u.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(u);
  };
  if (!data.user) return toLogin();

  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") return toLogin();

  if (path.startsWith("/admin")) {
    const { data: staff } = await sb.rpc("is_staff");
    if (!staff) return new NextResponse("Nicht gefunden", { status: 404 }); // Bereich nicht verraten
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.png|apple-icon.png|.*\\.(?:png|jpg|svg|webp|ico)$).*)"],
};
