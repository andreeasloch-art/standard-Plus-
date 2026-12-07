"use client";

import { create } from "zustand";

export type CategoryKey = "live" | "escort" | "sugar" | "shop";
export type ProfileTab = "about" | "gallery" | "escort" | "video" | "chat" | "shop" | "schedule" | "reviews" | "wishlist";
export type DashPanel = "termine" | "chats" | "upload" | "shop" | "einnahmen" | "live" | "boost" | "profil" | "tipmenu" | "vault" | "fans" | "blacklist" | "safety" | "referral" | "tours" | "verfuegbar" | "schutz" | "aktionen" | "statistik" | "vorschau";

export type SheetSpec =
  | { t: "category"; key: CategoryKey }
  | { t: "profile"; id: string; tab?: ProfileTab; productId?: string }
  | { t: "swipe" }
  | { t: "wallet" }
  | { t: "search"; step?: "wo" | "was" | "wann" | "wer" }
  | { t: "live"; id: string }
  | { t: "match"; id: string }
  | { t: "report"; id: string }
  | { t: "subscribe"; id: string }
  | { t: "dash"; panel: DashPanel }
  | { t: "story"; order: string[]; index: number }
  | { t: "location" }
  | { t: "tip"; profileId: string; context: "profil" | "beitrag" | "story" | "nachricht" | "stream"; convId?: string; preset?: string }
  | { t: "vote" }
  | { t: "agency"; id: string }
  | { t: "filters" };

interface UIState {
  stack: (SheetSpec & { sid: number })[];
  open: (s: SheetSpec) => void;
  /** Schließt das oberste Pop-up (über die Browser-History, damit „Zurück“ auf dem Handy funktioniert) */
  close: () => void;
  /** Ersetzt das oberste Pop-up (z. B. Tab-Wechsel ohne neuen History-Eintrag) */
  replace: (s: SheetSpec) => void;
  _pop: () => void;
}

let seq = 0;

export const useUI = create<UIState>()((set, get) => ({
  stack: [],
  open: (s) => {
    set((st) => ({ stack: [...st.stack, { ...s, sid: ++seq }] }));
    if (typeof window !== "undefined") window.history.pushState({ ...(window.history.state ?? {}), h24sheet: get().stack.length }, "");
  },
  close: () => {
    if (!get().stack.length) return;
    if (typeof window !== "undefined" && window.history.state?.h24sheet) window.history.back();
    else get()._pop();
  },
  replace: (s) => set((st) => ({ stack: [...st.stack.slice(0, -1), { ...s, sid: st.stack.at(-1)?.sid ?? ++seq }] })),
  _pop: () => set((st) => ({ stack: st.stack.slice(0, -1) })),
}));

/** Browser-Zurück schließt das oberste Pop-up */
export function installSheetHistory() {
  const onPop = () => {
    const { stack, _pop } = useUI.getState();
    if (stack.length) _pop();
  };
  window.addEventListener("popstate", onPop);
  return () => window.removeEventListener("popstate", onPop);
}
