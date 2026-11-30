"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  Coins,
  Compass,
  Flame,
  Home,
  Moon,
  Sun,
  MessageCircle,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  User as UserIcon,
  Wallet,
  X,
} from "lucide-react";
import { CATEGORY_TABS } from "@/lib/config";
import { useStore } from "@/lib/store";
import { cn, tokensToEur } from "@/lib/utils";
import { AgeGate } from "./AgeGate";
import { Logo } from "./Logo";
import { TopUpModal } from "./TopUpModal";
import { FilterPanel } from "./FilterPanel";
import { DEMO_PROFILES } from "@/lib/demo-data";

const UNGATED = ["/rechtliches"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrated = useStore((s) => s.hydrated);
  const ageVerified = useStore((s) => s.ageVerified);
  const gated = !UNGATED.some((p) => pathname.startsWith(p));
  const fullBleed = pathname.startsWith("/entdecken") || pathname.startsWith("/chat/");
  const showSidebars = !fullBleed && !pathname.startsWith("/verifizierung") && !pathname.startsWith("/registrieren") && !pathname.startsWith("/admin") && !pathname.startsWith("/buchen/");

  const theme = useStore((s) => s.theme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0D0611" : "#FBF6F9");
  }, [theme]);

  useEffect(() => {
    // Falls persist-Hydration ohne gespeicherten Zustand schon durch ist
    if (!useStore.getState().hydrated) useStore.setState({ hydrated: true });
  }, []);

  if (!hydrated) return <div className="min-h-dvh bg-base" />;
  if (gated && !ageVerified) return <AgeGate />;

  return (
    <>
      <Suspense>
        <TopBar />
      </Suspense>
      <div className={cn("mx-auto flex w-full max-w-[1680px] gap-6", !fullBleed && "px-4 lg:px-6")}>
        {showSidebars && (
          <aside className="sticky top-[7.5rem] hidden h-[calc(100dvh-8.5rem)] w-64 shrink-0 overflow-y-auto scrollbar-none lg:block">
            <FilterPanel />
          </aside>
        )}
        <main className={cn("min-w-0 flex-1", !fullBleed && "pb-28 pt-4 lg:pb-12")}>{children}</main>
        {showSidebars && (
          <aside className="sticky top-[7.5rem] hidden h-[calc(100dvh-8.5rem)] w-72 shrink-0 overflow-y-auto scrollbar-none xl:block">
            <WalletPanel />
          </aside>
        )}
      </div>
      <MobileNav />
      <TopUpModal />
      <LiveNotifier />
    </>
  );
}

function TopBar() {
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = pathname === "/" ? params.get("tab") ?? "live" : pathname.startsWith("/entdecken") ? "entdecken" : "";
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const setTopUpOpen = useStore((s) => s.setTopUpOpen);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const openBookings = useStore((s) => s.bookings.filter((b) => b.status === "requested" || b.status === "accepted").length);

  return (
    <header className={cn("glass sticky top-0 z-40 border-x-0 border-t-0", pathname.startsWith("/chat/") && "hidden lg:block")}>
      <div className="mx-auto flex h-16 max-w-[1680px] items-center gap-4 px-4 lg:px-6">
        <Logo />
        <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
          {user ? (
            <>
              <button onClick={() => setTopUpOpen(true)} className="btn btn-ghost !px-3 !py-2" aria-label="Tokens aufladen">
                <Coins className="h-4 w-4 text-gold" />
                <span className="font-bold text-gold">{balance}</span>
                <Plus className="h-3.5 w-3.5 text-muted" />
              </button>
              <Link href="/buchungen" className="btn btn-ghost relative !p-2" aria-label="Meine Buchungen">
                <CalendarDays className="h-4 w-4" />
                {openBookings > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-gold" />}
              </Link>
              <NotificationBell />
              <Link href="/konto" className="btn btn-ghost hidden !px-3 !py-2 sm:inline-flex" aria-label="Konto">
                <UserIcon className="h-4 w-4" />
                <span className="max-w-24 truncate">{user.username}</span>
              </Link>
            </>
          ) : (
            <>
              <Link href="/anmelden" className="btn btn-ghost hidden !py-2 sm:inline-flex">
                Anmelden
              </Link>
              <Link href="/registrieren" className="btn btn-primary !px-4 !py-2">
                Registrieren
              </Link>
            </>
          )}
          <ThemeToggle />
          <button
            className="btn btn-ghost !p-2 lg:hidden"
            aria-label="Filter"
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>
      <nav className="mx-auto flex max-w-[1680px] gap-1 overflow-x-auto px-4 pb-2 scrollbar-none lg:px-6" aria-label="Kategorien">
        {CATEGORY_TABS.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={cn(
              "relative shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition",
              tab === t.key ? "bg-ink text-base-2" : "text-muted hover:bg-ink/5 hover:text-ink",
            )}
          >
            {t.key === "live" && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-magenta live-pulse" />}
            {t.label}
          </Link>
        ))}
      </nav>
      {filtersOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 lg:hidden" onClick={() => setFiltersOpen(false)}>
          <div
            className="glass absolute inset-y-0 left-0 w-[86%] max-w-sm overflow-y-auto p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex justify-end">
              <button className="btn btn-ghost !p-2" onClick={() => setFiltersOpen(false)} aria-label="Schließen">
                <X className="h-4 w-4" />
              </button>
            </div>
            <FilterPanel />
          </div>
        </div>
      )}
    </header>
  );
}

function ThemeToggle() {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const dark = theme === "dark";
  return (
    <button
      className="btn btn-ghost !p-2"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Helles Design" : "Dunkles Design"}
      title={dark ? "Helles Design" : "Dunkles Design"}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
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
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-magenta px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="glass absolute right-0 top-12 z-50 w-80 rounded-2xl p-2">
          {notifications.length === 0 && <p className="p-4 text-center text-sm text-muted">Noch keine Benachrichtigungen</p>}
          {notifications.slice(0, 8).map((n) => (
            <Link
              key={n.id}
              href={n.href ?? "#"}
              onClick={() => setOpen(false)}
              className={cn("block rounded-xl p-3 text-sm hover:bg-ink/5", !n.read && "bg-magenta/10")}
            >
              {n.text}
              <div className="mt-0.5 text-[11px] text-muted">{new Date(n.at).toLocaleString("de-DE")}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function WalletPanel() {
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const tx = useStore((s) => s.transactions);
  const setTopUpOpen = useStore((s) => s.setTopUpOpen);
  const favorites = useStore((s) => s.favorites);
  const favProfiles = DEMO_PROFILES.filter((p) => favorites.includes(p.id));

  return (
    <div className="space-y-4">
      <div className="card relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold/20 blur-2xl" />
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <Wallet className="h-4 w-4" /> Wallet
        </div>
        {user ? (
          <>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-serif text-4xl text-gold">{balance}</span>
              <span className="text-sm text-muted">Tokens ≈ {tokensToEur(balance)}</span>
            </div>
            <button className="btn btn-gold mt-4 w-full" onClick={() => setTopUpOpen(true)}>
              <Plus className="h-4 w-4" /> Aufladen
            </button>
            <Link href="/wallet" className="mt-2 block text-center text-xs text-muted hover:text-ink">
              Alle Transaktionen →
            </Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">Melde dich an, um zu chatten, Trinkgeld zu geben und Inhalte freizuschalten.</p>
            <Link href="/registrieren" className="btn btn-primary mt-4 w-full">
              Kostenlos registrieren
            </Link>
          </>
        )}
      </div>

      {user && tx.length > 0 && (
        <div className="card p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Letzte Buchungen</h3>
          <ul className="space-y-2 text-sm">
            {tx.slice(0, 5).map((t) => (
              <li key={t.id} className="flex justify-between gap-2">
                <span className="truncate text-ink/80">{t.label}</span>
                <span className={t.tokens > 0 ? "text-emerald-400" : "text-ink/60"}>
                  {t.tokens > 0 ? "+" : ""}
                  {t.tokens}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card p-4">
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Deine Favoriten</h3>
        {favProfiles.length === 0 ? (
          <p className="text-sm text-muted">
            Tippe auf ♥ oder swipe rechts im <Link href="/entdecken" className="text-magenta">Entdecken-Modus</Link>.
          </p>
        ) : (
          <ul className="space-y-2">
            {favProfiles.slice(0, 6).map((p) => (
              <li key={p.id}>
                <Link href={`/profil/${p.slug}`} className="flex items-center justify-between rounded-lg p-1.5 text-sm hover:bg-ink/5">
                  <span>{p.displayName}</span>
                  <span className={cn("text-[11px]", p.status === "live" ? "text-magenta" : "text-muted")}>
                    {p.status === "live" ? "● live" : p.status === "online" ? "online" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {user?.roles.includes("anbieter") && user.verification !== "approved" && (
        <Link href="/verifizierung" className="card flex items-center gap-3 border-gold/40 p-4 text-sm hover:bg-ink/5">
          <ShieldCheck className="h-5 w-5 text-gold" />
          <span>
            {user.verification === "pending" ? "Verifizierung in Prüfung" : "Jetzt verifizieren & Profil freischalten"}
          </span>
        </Link>
      )}
    </div>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const unreadChats = useStore((s) => s.conversations.length);
  const items = [
    { href: "/", icon: Home, label: "Start" },
    { href: "/?tab=live", icon: Flame, label: "Live" },
    { href: "/entdecken", icon: Compass, label: "Entdecken" },
    { href: "/chat", icon: MessageCircle, label: "Chats", badge: unreadChats },
    { href: "/konto", icon: UserIcon, label: "Ich" },
  ];
  if (pathname.startsWith("/chat/")) return null;
  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-40 flex justify-around border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] lg:hidden">
      {items.map((i) => {
        const active = i.href === "/" ? pathname === "/" : pathname.startsWith(i.href.split("?")[0]) && i.href !== "/?tab=live";
        return (
          <Link key={i.label} href={i.href} className={cn("relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px]", active ? "text-magenta" : "text-muted")}>
            <i.icon className="h-5 w-5" />
            {i.label}
            {!!i.badge && <span className="absolute right-[28%] top-1.5 h-2 w-2 rounded-full bg-magenta" />}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Push-Hinweise "Deine Favoritin ist jetzt live". In Produktion: Supabase Realtime auf `presence`
 * + Web Push (VAPID). Hier: einmalig pro Sitzung für Favoriten, die laut Daten live sind.
 */
function LiveNotifier() {
  const favorites = useStore((s) => s.favorites);
  const notify = useStore((s) => s.notify);
  const user = useStore((s) => s.user);
  useEffect(() => {
    if (!user) return;
    const key = "h24-live-notified";
    const done = new Set<string>(JSON.parse(sessionStorage.getItem(key) ?? "[]"));
    DEMO_PROFILES.filter((p) => favorites.includes(p.id) && p.status === "live" && !done.has(p.id)).forEach((p) => {
      notify(`${p.displayName} ist jetzt live – schau vorbei!`, `/profil/${p.slug}`);
      done.add(p.id);
    });
    sessionStorage.setItem(key, JSON.stringify([...done]));
  }, [favorites, notify, user]);
  return null;
}
