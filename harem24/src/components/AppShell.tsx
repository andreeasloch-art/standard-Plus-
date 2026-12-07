"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, CalendarDays, Coins, Compass, Globe, Home, LayoutDashboard, MessageCircle, Plus, Search, User as UserIcon, LogOut } from "lucide-react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { LANGS, useT } from "@/lib/i18n";
import { scheduleOf } from "@/lib/extras";
import { activeSearchCount, matches } from "@/lib/filters";
import { isAvailableNow } from "@/lib/trust";
import { AgeGate } from "./AgeGate";
import { SearchPill } from "./SearchPill";
import { Logo } from "./Logo";
import { SheetHost } from "./sheets/SheetHost";
import { SessionGuard } from "./auth/SessionGuard";
import { signOut } from "@/lib/auth";
import { Footer } from "./Footer";
import { SpendNoticeToast } from "./account/SpendLimitCard";
import { ServiceWorkerRegistration } from "./AppInstall";

/** Ohne Altersabfrage erreichbar: Rechtliches und neutrale Stadtseiten (Profile dort erst nach AVS) */
const UNGATED = ["/rechtliches", "/stadt"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrated = useStore((s) => s.hydrated);
  const ageVerified = useStore((s) => s.ageVerified);
  const gated = !UNGATED.some((p) => pathname.startsWith(p));
  const fullBleed = pathname.startsWith("/entdecken") || pathname.startsWith("/chat/");

  // Nur helles Design
  useEffect(() => {
    document.documentElement.dataset.theme = "light";
  }, []);

  useEffect(() => {
    if (!useStore.getState().hydrated) useStore.setState({ hydrated: true });
  }, []);

  // Öffentliche Seiten schon serverseitig rendern (Suchmaschinen, schneller erster Eindruck)
  if (!hydrated) return gated ? <div className="min-h-dvh bg-base" /> : <main className="mx-auto w-full max-w-[1440px] px-4 pb-10 sm:px-6">{children}</main>;
  // JMStV: Altersprüfung vor jedem Erwachseneninhalt
  if (gated && !ageVerified) return <AgeGate />;

  return (
    <>
      <TopBar />
      <main className={cn("mx-auto w-full max-w-[1440px]", !fullBleed && "px-4 pb-10 sm:px-6")}>{children}</main>
      {!fullBleed && <Footer />}
      <MobileNav />
      <SheetHost />
      <LiveNotifier />
      <BackgroundJobs />
      <SessionGuard />
      <SpendNoticeToast />
      <ServiceWorkerRegistration />
    </>
  );
}

function TopBar() {
  const pathname = usePathname();
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const open = useUI((s) => s.open);
  const { t } = useT();

  return (
    <header className={cn("sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md", pathname.startsWith("/chat/") && "hidden lg:block")}>
      <div className="mx-auto grid h-16 max-w-[1440px] grid-cols-[minmax(64px,auto)_1fr_auto] items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:h-[76px]">
        <Logo className="h-9 shrink-0 sm:h-11" />
        <div className="flex justify-center">
          <SearchPill variant="desktop" />
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {!user && (
            <>
              <Link href="/anmelden" className="btn btn-ghost hidden !py-2 sm:inline-flex">{t("login")}</Link>
              <Link href="/registrieren" className="btn btn-primary !px-3 !py-2 text-sm sm:!px-4 sm:text-base">{t("register")}</Link>
            </>
          )}
          <LanguageMenu />
          <button onClick={() => open({ t: "wallet" })} className={cn("btn btn-ghost !gap-1.5 !px-2.5 !py-2 sm:!px-3", !user && "hidden sm:inline-flex")} aria-label={`Wallet: ${balance} Tokens`}>
            <Coins className="h-4 w-4 text-champagne" />
            <span className="font-bold">{user ? balance : 0}</span>
            <Plus className="hidden h-3.5 w-3.5 text-muted sm:block" />
          </button>
          {user ? (
            <>
              <NotificationBell />
              <AccountMenu />
            </>
          ) : (
            <Link href="/anmelden" className="btn btn-ghost !p-2 sm:hidden" aria-label={t("login")}><UserIcon className="h-4 w-4" /></Link>
          )}
        </div>
      </div>
    </header>
  );
}

function LanguageMenu() {
  const { lang } = useT();
  const setLang = useStore((s) => s.setLang);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="btn btn-ghost !gap-1 !px-2.5 !py-2 uppercase" aria-label="Sprache" aria-expanded={open}>
        <Globe className="h-4 w-4" /> <span className="hidden text-xs sm:inline">{lang}</span>
      </button>
      {open && (
        <div className="popup absolute right-0 top-12 z-50 w-44 animate-[fadeUp_.2s_ease-out] rounded-2xl p-1.5">
          {LANGS.map((l) => (
            <button key={l.code} onClick={() => { setLang(l.code); setOpen(false); }} className={cn("flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm hover:bg-base-2", lang === l.code && "font-semibold text-magenta")}>
              <span>{l.flag}</span> {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AccountMenu() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, [open]);
  if (!user) return null;
  const item = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-ink/5";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-violet to-magenta font-serif text-lg text-white" aria-label="Konto-Menü" aria-expanded={open}>
        {user.username[0]?.toUpperCase()}
      </button>
      {open && (
        <div className="popup absolute right-0 top-12 z-50 w-60 animate-[fadeUp_.2s_ease-out] rounded-2xl p-1.5" onClick={() => setOpen(false)}>
          <div className="px-3 py-2 text-xs text-muted">{user.username}</div>
          <Link href="/konto" className={item}><UserIcon className="h-4 w-4" /> Mein Konto</Link>
          <Link href="/buchungen" className={item}><CalendarDays className="h-4 w-4" /> Meine Buchungen</Link>
          <Link href="/chat" className={item}><MessageCircle className="h-4 w-4" /> Chats</Link>
          <Link href="/wallet" className={item}><Coins className="h-4 w-4" /> Wallet</Link>
          {user.roles.includes("anbieter") ? (
            <Link href="/anbieter" className={item}><LayoutDashboard className="h-4 w-4 text-gold" /> Anbieter-Bereich</Link>
          ) : (
            <Link href="/verifizierung" className={item}><LayoutDashboard className="h-4 w-4 text-gold" /> Anbieter:in werden</Link>
          )}
          <div className="my-1 border-t border-line" />
          <button
            className={cn(item, "w-full text-left")}
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
          >
            <LogOut className="h-4 w-4" /> Abmelden
          </button>
        </div>
      )}
    </div>
  );
}

function NotificationBell() {
  const notifications = useStore((s) => s.notifications);
  const markRead = useStore((s) => s.markNotificationsRead);
  const [open, setOpen] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <div className="relative">
      <button
        className="btn btn-ghost relative !p-2"
        aria-label="Benachrichtigungen"
        onClick={() => {
          setOpen(!open);
          if (!open) setTimeout(markRead, 1500);
        }}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-magenta px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="popup absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] animate-[fadeUp_.2s_ease-out] rounded-2xl p-2">
          {notifications.length === 0 && <p className="p-4 text-center text-sm text-muted">Noch keine Benachrichtigungen</p>}
          {notifications.slice(0, 8).map((n) => (
            <Link key={n.id} href={n.href ?? "#"} onClick={() => setOpen(false)} className={cn("block rounded-xl p-3 text-sm hover:bg-ink/5", !n.read && "bg-magenta/10")}>
              {n.text}
              <div className="mt-0.5 text-[11px] text-muted">{new Date(n.at).toLocaleString("de-DE")}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const open = useUI((s) => s.open);
  const chats = useStore((s) => s.conversations.length);
  const searchCount = useStore((s) => activeSearchCount(s.homeFilters));
  const { t } = useT();
  if (pathname.startsWith("/chat/")) return null;
  const cls = (active: boolean) => cn("relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px]", active ? "text-magenta" : "text-muted");
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navigation">
      <Link href="/" className={cls(pathname === "/")}><Home className="h-5 w-5" /> {t("nav_start")}</Link>
      <button onClick={() => open({ t: "search" })} className={cls(searchCount > 0)} aria-label={searchCount ? `${t("nav_search")} (${searchCount} aktiv)` : t("nav_search")}>
        <Search className="h-5 w-5" /> {t("nav_search")}
        {searchCount > 0 && <span className="absolute right-[26%] top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-magenta px-1 text-[9px] font-bold text-white">{searchCount}</span>}
      </button>
      <button onClick={() => open({ t: "swipe" })} className={cls(false)}>
        <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-magenta text-white shadow-[0_0_24px_-4px_var(--color-magenta)]"><Compass className="h-6 w-6" /></span>
        {t("nav_discover")}
      </button>
      <Link href="/chat" className={cls(pathname.startsWith("/chat"))}>
        <MessageCircle className="h-5 w-5" /> {t("nav_chats")}
        {chats > 0 && <span className="absolute right-[30%] top-2 h-2 w-2 rounded-full bg-magenta" />}
      </Link>
      <Link href="/konto" className={cls(pathname.startsWith("/konto") || pathname.startsWith("/anbieter"))}><UserIcon className="h-5 w-5" /> {t("nav_me")}</Link>
    </nav>
  );
}

/** "Deine Favoritin ist jetzt live" – in Produktion Realtime-Presence + Web Push */
function LiveNotifier() {
  const favorites = useStore((s) => s.favorites);
  const notify = useStore((s) => s.notify);
  const user = useStore((s) => s.user);
  useEffect(() => {
    if (!user) return;
    const key = "h24-live-notified";
    let done: Set<string>;
    try {
      done = new Set<string>(JSON.parse(sessionStorage.getItem(key) ?? "[]"));
    } catch {
      done = new Set();
    }
    DEMO_PROFILES.filter((p) => favorites.includes(p.id) && p.status === "live" && !done.has(p.id)).forEach((p) => {
      notify(`${p.displayName} ist jetzt live – schau vorbei!`, "/");
      done.add(p.id);
    });
    DEMO_PROFILES.filter((p) => favorites.includes(p.id) && isAvailableNow(p) && !done.has(`now-${p.id}`)).forEach((p) => {
      notify(`${p.displayName} ist jetzt verfügbar – bis ${new Date(p.availableNowUntil!).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`, `/profil/${p.slug}`);
      done.add(`now-${p.id}`);
    });
    try {
      sessionStorage.setItem(key, JSON.stringify([...done]));
    } catch {}
  }, [favorites, notify, user]);
  return null;
}

/** Erinnerungen an Sendeplan-Termine (Push) und Sicherheits-Check-ins prüfen */
function BackgroundJobs() {
  const reminders = useStore((s) => s.reminders);
  const notify = useStore((s) => s.notify);
  const sweepCheckins = useStore((s) => s.sweepCheckins);
  useEffect(() => {
    const run = () => {
      sweepCheckins();
      let done: string[] = [];
      try {
        done = JSON.parse(sessionStorage.getItem("h24-reminded") ?? "[]");
      } catch {}
      DEMO_PROFILES.forEach((p) =>
        scheduleOf(p).forEach((s) => {
          const mins = (new Date(s.start).getTime() - Date.now()) / 6e4;
          if (reminders.includes(s.id) && mins <= 10 && mins > -30 && !done.includes(s.id)) {
            notify(`${p.displayName}: „${s.title}“ ${mins > 0 ? `startet in ${Math.ceil(mins)} Min.` : "läuft jetzt"}`, `/profil/${p.slug}`);
            done.push(s.id);
          }
        }),
      );
      try {
        sessionStorage.setItem("h24-reminded", JSON.stringify(done));
      } catch {}
      // Gespeicherte Suchen: neue Treffer melden (einmal pro Profil)
      const st = useStore.getState();
      if (st.user) {
        const hidden = new Set(st.blocked);
        st.savedSearches.filter((x) => x.notify).forEach((x) => {
          const fresh = DEMO_PROFILES.filter((p) => !hidden.has(p.id) && matches(p, x.filters) && !x.seen.includes(p.id));
          if (!fresh.length) return;
          notify(`${fresh.length} neue${fresh.length === 1 ? "r" : ""} Treffer für deine Suche „${x.name}“: ${fresh.slice(0, 3).map((p) => p.displayName).join(", ")}`, "/");
          st.markSearchSeen(x.id, fresh.map((p) => p.id));
        });
      }
    };
    run();
    const t = setInterval(run, 30_000);
    return () => clearInterval(t);
  }, [reminders, notify, sweepCheckins]);
  return null;
}
