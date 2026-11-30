"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { useStore } from "@/lib/store";
import { ProfileVisual } from "@/components/ProfileVisual";

export default function ChatListPage() {
  const user = useStore((s) => s.user);
  const conversations = useStore((s) => s.conversations);
  const blocked = useStore((s) => s.blocked);

  if (!user)
    return (
      <div className="card mx-auto mt-6 max-w-md p-6 text-center">
        <p>Melde dich an, um zu chatten.</p>
        <Link href="/anmelden?next=/chat" className="btn btn-primary mt-4">Anmelden</Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 font-serif text-3xl">Nachrichten</h1>
      {conversations.length === 0 ? (
        <div className="card p-10 text-center">
          <MessageCircle className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 text-muted">Noch keine Chats. Starte einen über ein Profil oder durch ein Match.</p>
          <Link href="/entdecken" className="btn btn-primary mt-4">Entdecken</Link>
        </div>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {conversations
            .filter((c) => !blocked.includes(c.profileId))
            .map((c) => {
              const p = getProfile(c.profileId);
              if (!p) return null;
              const last = [...c.messages].reverse().find((m) => m.kind !== "system");
              return (
                <li key={c.id}>
                  <Link href={`/chat/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-white/5">
                    <div className="relative">
                      <ProfileVisual profile={p} className="h-14 w-14 rounded-full" />
                      {(p.status === "live" || p.status === "online") && (
                        <span className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full ring-2 ring-base-2 ${p.status === "live" ? "bg-magenta" : "bg-emerald-400"}`} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{p.displayName}</span>
                        {c.matchedAt && <span className="chip !py-0 text-[10px] text-magenta">Match</span>}
                      </div>
                      <p className="truncate text-sm text-muted">
                        {last?.kind === "ppv" ? "🔒 Exklusive Nachricht" : last?.kind === "tip" ? `💰 Trinkgeld ${last.tokens} T` : last?.kind === "voice" ? "🎤 Sprachnachricht" : last?.kind === "image" ? "📷 Bild" : last?.text}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
        </ul>
      )}
    </div>
  );
}
