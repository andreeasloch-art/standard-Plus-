"use client";

import { useRouter } from "next/navigation";
import { Bell, BellOff, Bookmark, Search, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

export function SavedSearchesCard() {
  const router = useRouter();
  const open = useUI((s) => s.open);
  const list = useStore((s) => s.savedSearches);
  const remove = useStore((s) => s.removeSearch);
  const setFilters = useStore((s) => s.setHomeFilters);
  const toggle = (id: string) => useStore.setState((s) => ({ savedSearches: s.savedSearches.map((x) => (x.id === id ? { ...x, notify: !x.notify } : x)) }));

  return (
    <div className="card space-y-3 p-5" id="suchen">
      <h2 className="flex items-center gap-2 font-serif text-2xl"><Bookmark className="h-5 w-5 text-magenta" /> Gespeicherte Suchen</h2>
      {list.length === 0 ? (
        <div className="rounded-2xl bg-base-2 p-4 text-sm text-muted">
          Speichere eine Suche (z. B. „Berlin · Escorts · Heute“) und wir sagen dir Bescheid, sobald neue passende Profile dazukommen.
          <button onClick={() => open({ t: "search" })} className="btn btn-ghost mt-3 !py-2"><Search className="h-4 w-4" /> Suche starten</button>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
          {list.map((x) => (
            <li key={x.id} className="flex items-center gap-2 px-3 py-2.5">
              <button
                className="min-w-0 flex-1 text-left"
                onClick={() => {
                  setFilters(x.filters);
                  router.push("/");
                }}
              >
                <b className="block truncate text-sm">{x.name}</b>
                <span className="text-xs text-muted">gespeichert am {new Date(x.createdAt).toLocaleDateString("de-DE")} · anzeigen →</span>
              </button>
              <button onClick={() => toggle(x.id)} aria-pressed={x.notify} aria-label={x.notify ? "Benachrichtigung aus" : "Benachrichtigung an"} className="rounded-full p-2 text-muted hover:bg-base-2">
                {x.notify ? <Bell className="h-4 w-4 text-magenta" /> : <BellOff className="h-4 w-4" />}
              </button>
              <button onClick={() => remove(x.id)} aria-label="Suche löschen" className="rounded-full p-2 text-muted hover:bg-base-2 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
