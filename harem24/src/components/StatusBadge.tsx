"use client";

import { useEffect, useState } from "react";
import type { Profile } from "@/lib/types";
import { cn, timeUntil } from "@/lib/utils";

export function StatusBadge({ profile, className }: { profile: Profile; className?: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (profile.status !== "available_today") return;
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, [profile.status]);

  switch (profile.status) {
    case "live":
      return (
        <span className={cn("chip live-pulse !border-magenta/50 !bg-magenta text-white", className)}>
          <span className="h-1.5 w-1.5 rounded-full bg-white" /> LIVE · Jetzt im Cam-Chat
        </span>
      );
    case "online":
      return (
        <span className={cn("chip !bg-emerald-500/20 text-emerald-300", className)}>
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Online
        </span>
      );
    case "available_today": {
      const until = profile.availableFrom ? timeUntil(profile.availableFrom) : "";
      return (
        <span className={cn("chip !bg-gold/15 text-gold", className)}>
          ● Heute verfügbar{until && until !== "jetzt" ? ` · in ${until}` : ""}
        </span>
      );
    }
    case "traveling":
      return <span className={cn("chip !bg-violet/20 text-violet-200", className)}>✈ Auf Reisen in {profile.travelDestination}</span>;
    default:
      return <span className={cn("chip text-muted", className)}>Offline</span>;
  }
}
