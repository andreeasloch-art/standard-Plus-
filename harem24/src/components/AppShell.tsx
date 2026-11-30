"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, CalendarDays, Coins, Compass, Home, LayoutDashboard, MessageCircle, Moon, Plus, Search, Sun, User as UserIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { AgeGate } from "./AgeGate";
import { Logo } from "./Logo";
import { SheetHost } from "./sheets/SheetHost";

const UNGATED = ["/rechtliches"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrated = useStore((s) => s.hydrated);
  const ageVerified = useStore((s) => s.ageVerified);
  const theme = useStore((s) => s.theme);
  const gated = !UNGATED.some((p) => pathname.startsWith(p));
  const fullBleed = pathname.startsWith("/entdecken") || pathname.startsWith("/chat/");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0D0611" : "#FBF6F9");
  }, [theme]);

  useEffect(() => {
    if (!useStore.getState().hydrated) useStore.setState({ hydrated: true });
  }, []);

  if (!hydrated) return <div className="min-h-dvh bg-base" />;
  // JMStV: Altersprüfung vor jedem Erwachseneninhalt
  if (gated && !ageVerified) return <AgeGate />;

  return (
    <>
      <TopBar />
      <main className={cn("mx-auto w-full max-w-[1440px]", !fullBleed && "px-4 pb-28 pt-2 sm:px-6 lg:pb-16")}>{children}</main>
      <MobileNav />
      <SheetHost />
      <LiveNotifier />
    </>
  );
}

function TopBar() {
  const pathname = usePathname();
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const open = useUI((s) => s.open);
  const home = pathname === "/";

  return (
    <header className={cn("sticky top-0 z-40 transition", pathname.startsWith("/chat/") && "hidden lg:block")}>
      <div className="glass !border-x-0 !border-t-0">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6">
          <Logo />
          {!home && (
            <button onClick={() => open({ t: "search" })} className="ml-4 hidden max-w-sm flex-1 items-center gap-2 rounded-full bg-ink/5 px-4 py-2 text-sm text-muted transition hover:bg-ink/10 md:flex" aria-label="Suche öffnen">
              <Search className="h-4 w-4" /> Suchen …
            </button>
          )}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {user ? (
              <>
                <button onClick={() => open({ t: "wallet" })} className="btn btn-ghost !gap-1.5 !px-3 !py-2" aria-label={`Wallet: ${balance} Tokens`}>
                  <Coins className="h-4 w-4 text-gold" />
                  <span className="font-bold text-gold">{balance}</span>
                  <Plus className="h-3.5 w-3.5 text-muted" />
                </button>
                <NotificationBell />
                <AccountMenu />
              </>
            ) : (
              <>
                <Link href="/anmelden" className="btn btn-ghost hidden !py-2 sm:inline-flex">Anmelden</Link>
                <Link href="/registrieren" className="btn btn-primary !px-4 !py-2">Registrieren</Link>
                <ThemeToggle />
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function ThemeToggle({ className }: { className?: string }) {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const dark = theme === "dark";
  return (
    <button className={cn("btn btn-ghost !p-2", className)} onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Helles Design" : "Dunkles Design"} title={dark ? "Helles Design" : "Dunkles Design"}>
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

function AccountMenu() {
  const user = useStore((s) => s.user);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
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
        <div className="glass absolute right-0 top-12 z-50 w-60 animate-[fadeUp_.2s_ease-out] rounded-2xl p-1.5" onClick={() => setOpen(false)}>
          <div className="px-3 py-2 text-xs text-muted">{user.username}</div>
          <Link href="/konto" className={item}><UserIcon className="h-4 w-4" /> Mein Konto</Link>
          <Link href="/buchungen" className={item}><CalendarDays className="h-4 w-4" /> Meine Buchungen</Link>
          <Link href="/chat" className={item}><MessageCircle className="h-4 w-4" /> Chats</Link>
          {user.roles.includes("anbieter") ? (
            <Link href="/anbieter" className={item}><LayoutDashboard className="h-4 w-4 text-gold" /> Anbieter-Bereich</Link>
          ) : (
            <Link href="/verifizierung" className={item}><LayoutDashboard className="h-4 w-4 text-gold" /> Anbieter:in werden</Link>
          )}
          <button className={cn(item, "w-full")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {theme === "dark" ? "Helles Design" : "Dunkles Design"}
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
        <div className="glass absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] animate-[fadeUp_.2s_ease-out] rounded-2xl p-2">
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
  if (pathname.startsWith("/chat/")) return null;
  const cls = (active: boolean) => cn("relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px]", active ? "text-magenta" : "text-muted");
  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-40 flex !border-x-0 !border-b-0 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Navigation">
      <Link href="/" className={cls(pathname === "/")}><Home className="h-5 w-5" /> Start</Link>
      <button onClick={() => open({ t: "search" })} className={cls(false)}><Search className="h-5 w-5" /> Suche</button>
      <button onClick={() => open({ t: "swipe" })} className={cls(false)}>
        <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-magenta text-white shadow-[0_0_24px_-4px_var(--color-magenta)]"><Compass className="h-6 w-6" /></span>
        Entdecken
      </button>
      <Link href="/chat" className={cls(pathname.startsWith("/chat"))}>
        <MessageCircle className="h-5 w-5" /> Chats
        {chats > 0 && <span className="absolute right-[30%] top-2 h-2 w-2 rounded-full bg-magenta" />}
      </Link>
      <Link href="/konto" className={cls(pathname.startsWith("/konto") || pathname.startsWith("/anbieter"))}><UserIcon className="h-5 w-5" /> Ich</Link>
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
    try {
      sessionStorage.setItem(key, JSON.stringify([...done]));
    } catch {}
  }, [favorites, notify, user]);
  return null;
}
