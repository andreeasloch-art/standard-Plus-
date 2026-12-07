"use client";

import Link from "next/link";
import { Ban, BarChart3, Eye, CalendarDays, Globe2, Percent, Timer, Folder, Heart, ImagePlus, MessageCircle, Plane, Rocket, ShieldAlert, ShieldCheck, ShoppingBag, Share2, UserRound, Users, Wallet } from "lucide-react";
import { useStore } from "@/lib/store";
import { ProviderAtAGlance } from "@/components/account/AtAGlance";
import { useUI, type DashPanel } from "@/lib/ui";
import { cn } from "@/lib/utils";

const TILES: { panel: DashPanel; label: string; icon: React.ComponentType<{ className?: string }>; tone: string }[] = [
  { panel: "profil", label: "Mein Profil", icon: UserRound, tone: "from-ink/15 to-ink/5 text-ink" },
  { panel: "vorschau", label: "Profil-Vorschau", icon: Eye, tone: "from-magenta/20 to-champagne/10 text-magenta" },
  { panel: "verfuegbar", label: "Verfügbarkeit", icon: Timer, tone: "from-online/25 to-online/5 text-emerald-700" },
  { panel: "statistik", label: "Statistik", icon: BarChart3, tone: "from-violet/25 to-violet/5 text-violet" },
  { panel: "aktionen", label: "Aktionen & Links", icon: Percent, tone: "from-magenta/25 to-magenta/5 text-magenta" },
  { panel: "schutz", label: "Privatsphäre & Schutz", icon: Globe2, tone: "from-ink/10 to-ink/5 text-ink" },
  { panel: "termine", label: "Termine", icon: CalendarDays, tone: "from-gold/30 to-gold/5 text-gold" },
  { panel: "chats", label: "Chats", icon: MessageCircle, tone: "from-magenta/30 to-magenta/5 text-magenta" },
  { panel: "upload", label: "Inhalte hochladen", icon: ImagePlus, tone: "from-violet/30 to-violet/5 text-violet-300" },
  { panel: "shop", label: "Shop", icon: ShoppingBag, tone: "from-emerald-500/25 to-emerald-500/5 text-emerald-300" },
  { panel: "einnahmen", label: "Einnahmen", icon: Wallet, tone: "from-sky-500/25 to-sky-500/5 text-sky-300" },
  { panel: "tipmenu", label: "Trinkgeld-Menü", icon: Heart, tone: "from-magenta/25 to-magenta/5 text-magenta" },
  { panel: "vault", label: "Mediathek", icon: Folder, tone: "from-violet/20 to-violet/5 text-violet" },
  { panel: "fans", label: "Fan-Listen", icon: Users, tone: "from-champagne/30 to-champagne/5 text-gold" },
  { panel: "tours", label: "City-Tours", icon: Plane, tone: "from-sky-500/20 to-sky-500/5 text-sky-300" },
  { panel: "safety", label: "Sicherheit", icon: ShieldAlert, tone: "from-emerald-500/20 to-emerald-500/5 text-emerald-300" },
  { panel: "blacklist", label: "Blacklist", icon: Ban, tone: "from-red-500/15 to-red-500/5 text-red-300" },
  { panel: "referral", label: "Empfehlung", icon: Share2, tone: "from-ink/10 to-ink/5 text-ink" },
];

export default function ProviderDashboard() {
  const user = useStore((s) => s.user);
  const provider = useStore((s) => s.provider);
  const setProvider = useStore((s) => s.setProvider);
  const openRequests = useStore((s) => s.bookings.filter((b) => b.status === "requested").length);
  const open = useUI((s) => s.open);
  const activeBoosts = useStore((s) => s.myBoosts.filter((b) => new Date(b.endsAt).getTime() > Date.now()).length);

  if (!user)
    return (
      <div className="mx-auto mt-10 max-w-sm text-center">
        <Link href="/registrieren?rolle=anbieter" className="btn btn-gold">Als Anbieter:in starten</Link>
      </div>
    );

  const verified = user.verification === "approved";
  const toggleLive = () => {
    if (!verified || !provider.live) open({ t: "dash", panel: "live" });
    else setProvider({ live: false });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pt-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl">Hallo {user.username}</h1>
        {!verified && (
          <Link href="/verifizierung" className="chip !border-gold/40 !bg-gold/10 !px-3 !py-1.5 text-gold">
            <ShieldCheck className="h-4 w-4" /> {user.verification === "pending" ? "In Prüfung" : "Verifizieren"}
          </Link>
        )}
      </div>

      <ProviderAtAGlance />

      {/* Großer Live-Schalter */}
      <button
        onClick={toggleLive}
        role="switch"
        aria-checked={provider.live}
        className={cn(
          "relative flex w-full items-center justify-between overflow-hidden rounded-[2rem] p-6 text-left transition duration-300 sm:p-8",
          provider.live ? "bg-gradient-to-r from-magenta to-violet text-white shadow-[0_20px_60px_-20px_var(--color-magenta)]" : "bg-ink/5 ring-1 ring-line",
        )}
      >
        <span>
          <span className="block font-serif text-3xl sm:text-4xl">{provider.live ? "Du bist live" : "Live gehen"}</span>
          <span className={cn("text-sm", provider.live ? "text-white/80" : "text-muted")}>
            {provider.live ? `${provider.liveMode === "free" ? "Free-Chat" : provider.liveMode === "private" ? "Private" : "Exklusiv"} · tippen zum Beenden` : verified ? "Kamera-Vorschau & Modus wählen" : "Nach Verifizierung verfügbar"}
          </span>
        </span>
        <span className={cn("relative h-12 w-20 shrink-0 rounded-full transition", provider.live ? "bg-white/30" : "bg-ink/15")}>
          <span className={cn("absolute top-1 h-10 w-10 rounded-full shadow-lg transition-all duration-300", provider.live ? "left-9 bg-white" : "left-1 bg-ink/60")}>
            {provider.live && <span className="absolute inset-3 rounded-full bg-magenta live-pulse" />}
          </span>
        </span>
      </button>

      {/* Boost */}
      <button
        onClick={() => open({ t: "dash", panel: "boost" })}
        className="group relative flex w-full items-center justify-between overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#e3d7a8] via-[#b6a05a] to-[#8a7538] p-6 text-left text-[#22140a] transition duration-200 hover:-translate-y-1 sm:p-7"
      >
        <span>
          <span className="block font-serif text-3xl">Boost</span>
          <span className="text-sm opacity-75">Story-Highlight · Profil-Boost · Stadt-Top</span>
        </span>
        <Rocket className="h-12 w-12 opacity-70 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
        {activeBoosts > 0 && <span className="absolute right-5 top-4 rounded-full bg-black/80 px-2 py-0.5 text-xs font-bold text-champagne">{activeBoosts} aktiv</span>}
      </button>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TILES.map((t, i) => (
          <button
            key={t.panel}
            onClick={() => open({ t: "dash", panel: t.panel })}
            className={cn("group relative flex aspect-[4/3] flex-col justify-between rounded-2xl bg-gradient-to-br p-5 text-left ring-1 ring-line transition duration-200 hover:-translate-y-1", t.tone, i === 0 && "sm:col-span-1")}
          >
            <t.icon className="h-8 w-8 transition-transform group-hover:scale-110" />
            <span className="font-serif text-xl text-ink">{t.label}</span>
            {t.panel === "termine" && openRequests > 0 && (
              <span className="absolute right-4 top-4 grid h-6 min-w-6 place-items-center rounded-full bg-magenta px-1.5 text-xs font-bold text-white">{openRequests}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
