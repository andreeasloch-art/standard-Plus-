"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_MUTUAL_INTEREST, getProfile } from "./demo-data";
import { SUPER_LIKE_TOKENS } from "./config";
import type {
  ChatMessage,
  Conversation,
  OfferType,
  Transaction,
  TxKind,
  User,
  VerificationSubmission,
} from "./types";

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const now = () => new Date().toISOString();

export interface Filters {
  city: string;
  radiusKm: number;
  offer: OfferType | "";
  maxPrice: number;
  minAge: number;
  maxAge: number;
  language: string;
  todayOnly: boolean;
  verifiedOnly: boolean;
}

export const DEFAULT_FILTERS: Filters = {
  city: "",
  radiusKm: 50,
  offer: "",
  maxPrice: 1000,
  minAge: 18,
  maxAge: 60,
  language: "",
  todayOnly: false,
  verifiedOnly: true,
};

export interface Notification {
  id: string;
  text: string;
  href?: string;
  at: string;
  read: boolean;
}

type SpendResult = { ok: true } | { ok: false; reason: "insufficient" | "auth" };

interface State {
  ageVerified: boolean;
  ageVerifiedVia?: string;
  user: User | null;
  balance: number;
  transactions: Transaction[];
  favorites: string[];
  passed: string[];
  superLiked: string[];
  conversations: Conversation[];
  blocked: string[];
  reports: { id: string; profileId: string; reason: string; details: string; at: string }[];
  submissions: VerificationSubmission[];
  filters: Filters;
  notifications: Notification[];
  topUpOpen: boolean;
  hydrated: boolean;

  setAgeVerified: (via: string) => void;
  register: (u: Omit<User, "id" | "premium" | "incognito" | "verification">) => void;
  login: (email: string) => void;
  logout: () => void;
  updateUser: (patch: Partial<User>) => void;

  topUp: (tokens: number, label: string) => void;
  spend: (tokens: number, kind: TxKind, label: string, profileId?: string) => SpendResult;
  setTopUpOpen: (open: boolean) => void;

  toggleFavorite: (id: string) => void;
  swipe: (id: string, dir: "left" | "right" | "up") => { match: boolean; result: SpendResult };
  resetSwipes: () => void;

  ensureConversation: (profileId: string, matched?: boolean) => string;
  sendMessage: (convId: string, msg: Omit<ChatMessage, "id" | "at" | "from">) => void;
  unlockMessage: (convId: string, msgId: string) => SpendResult;

  block: (id: string) => void;
  unblock: (id: string) => void;
  report: (profileId: string, reason: string, details: string) => void;

  submitVerification: (s: Omit<VerificationSubmission, "id" | "submittedAt" | "state" | "userId" | "username">) => void;
  reviewSubmission: (id: string, state: "approved" | "rejected", note?: string) => void;

  setFilters: (f: Partial<Filters>) => void;
  resetFilters: () => void;
  notify: (text: string, href?: string) => void;
  markNotificationsRead: () => void;
}

function seedConversation(profileId: string, matched: boolean): Conversation {
  const p = getProfile(profileId);
  const msgs: ChatMessage[] = [
    {
      id: uid(),
      from: "system",
      kind: "system",
      text: matched
        ? `Match mit ${p?.displayName}! Ihr habt beide Interesse gezeigt. Der Chat ist freigeschaltet.`
        : `Chat mit ${p?.displayName} gestartet.`,
      at: now(),
    },
    ...demoWelcomeFor(profileId),
  ];
  return { id: uid(), profileId, messages: msgs, matchedAt: matched ? now() : undefined };
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ageVerified: false,
      user: null,
      balance: 0,
      transactions: [],
      favorites: [],
      passed: [],
      superLiked: [],
      conversations: [],
      blocked: [],
      reports: [],
      submissions: [],
      filters: DEFAULT_FILTERS,
      notifications: [],
      topUpOpen: false,
      hydrated: false,

      setAgeVerified: (via) => set({ ageVerified: true, ageVerifiedVia: via }),

      register: (u) => {
        const user: User = { ...u, id: uid(), premium: false, incognito: false, verification: "none" };
        set({ user, balance: 50 });
        get().notify("Willkommen bei Harem24! 50 Start-Tokens wurden gutgeschrieben (Demo).", "/wallet");
        set((s) => ({
          transactions: [
            { id: uid(), kind: "topup", tokens: 50, label: "Willkommensbonus (Demo)", at: now() },
            ...s.transactions,
          ],
        }));
      },

      login: (email) => {
        const existing = get().user;
        if (existing && existing.email === email) return;
        set({
          user: {
            id: uid(),
            username: email.split("@")[0],
            email,
            roles: ["kunde"],
            gender: "mann",
            birthdate: "1990-01-01",
            city: "Berlin",
            premium: false,
            incognito: false,
            verification: "none",
          },
        });
      },

      logout: () => set({ user: null }),

      updateUser: (patch) => set((s) => (s.user ? { user: { ...s.user, ...patch } } : {})),

      topUp: (tokens, label) =>
        set((s) => ({
          balance: s.balance + tokens,
          transactions: [{ id: uid(), kind: "topup", tokens, label, at: now() }, ...s.transactions],
        })),

      spend: (tokens, kind, label, profileId) => {
        const s = get();
        if (!s.user) return { ok: false, reason: "auth" };
        if (s.balance < tokens) {
          set({ topUpOpen: true });
          return { ok: false, reason: "insufficient" };
        }
        set({
          balance: s.balance - tokens,
          transactions: [{ id: uid(), kind, tokens: -tokens, label, profileId, at: now() }, ...s.transactions],
        });
        return { ok: true };
      },

      setTopUpOpen: (open) => set({ topUpOpen: open }),

      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id],
        })),

      swipe: (id, dir) => {
        const s = get();
        if (dir === "left") {
          set({ passed: [...s.passed, id] });
          return { match: false, result: { ok: true } };
        }
        if (dir === "up") {
          const p = getProfile(id);
          const r = s.spend(SUPER_LIKE_TOKENS, "super_like", `Super-Like an ${p?.displayName}`, id);
          if (!r.ok) return { match: false, result: r };
          set((st) => ({ superLiked: [...st.superLiked, id] }));
        }
        set((st) => ({ favorites: st.favorites.includes(id) ? st.favorites : [...st.favorites, id] }));
        const match = DEMO_MUTUAL_INTEREST.has(id);
        if (match) {
          get().ensureConversation(id, true);
          const p = getProfile(id);
          get().notify(`Match mit ${p?.displayName}! Chat ist freigeschaltet.`, `/chat`);
        }
        return { match, result: { ok: true } };
      },

      resetSwipes: () => set({ passed: [] }),

      ensureConversation: (profileId, matched = false) => {
        const existing = get().conversations.find((c) => c.profileId === profileId);
        if (existing) {
          if (matched && !existing.matchedAt) {
            set((s) => ({
              conversations: s.conversations.map((c) => (c.id === existing.id ? { ...c, matchedAt: now() } : c)),
            }));
          }
          return existing.id;
        }
        const conv = seedConversation(profileId, matched);
        set((s) => ({ conversations: [conv, ...s.conversations] }));
        return conv.id;
      },

      sendMessage: (convId, msg) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === convId ? { ...c, messages: [...c.messages, { ...msg, id: uid(), at: now(), from: "me" }] } : c,
          ),
        })),

      unlockMessage: (convId, msgId) => {
        const conv = get().conversations.find((c) => c.id === convId);
        const msg = conv?.messages.find((m) => m.id === msgId);
        if (!conv || !msg || msg.unlocked) return { ok: true };
        const p = getProfile(conv.profileId);
        const r = get().spend(msg.tokens ?? 0, "ppv_unlock", `PPV-Nachricht von ${p?.displayName}`, conv.profileId);
        if (r.ok) {
          set((s) => ({
            conversations: s.conversations.map((c) =>
              c.id === convId
                ? { ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, unlocked: true } : m)) }
                : c,
            ),
          }));
        }
        return r;
      },

      block: (id) => set((s) => ({ blocked: s.blocked.includes(id) ? s.blocked : [...s.blocked, id] })),
      unblock: (id) => set((s) => ({ blocked: s.blocked.filter((b) => b !== id) })),

      report: (profileId, reason, details) =>
        set((s) => ({ reports: [{ id: uid(), profileId, reason, details, at: now() }, ...s.reports] })),

      submitVerification: (sub) => {
        const u = get().user;
        if (!u) return;
        const full: VerificationSubmission = {
          ...sub,
          id: uid(),
          userId: u.id,
          username: u.username,
          submittedAt: now(),
          state: "pending",
        };
        set((s) => ({
          submissions: [full, ...s.submissions.filter((x) => x.userId !== u.id)],
          user: s.user ? { ...s.user, verification: "pending" } : s.user,
        }));
        get().notify("Deine Verifizierung ist eingegangen und wird geprüft (i. d. R. < 24 h).", "/verifizierung");
      },

      reviewSubmission: (id, state, note) => {
        const sub = get().submissions.find((x) => x.id === id);
        set((s) => ({
          submissions: s.submissions.map((x) => (x.id === id ? { ...x, state, note } : x)),
          user: s.user && sub && s.user.id === sub.userId ? { ...s.user, verification: state } : s.user,
        }));
        if (sub && get().user?.id === sub.userId) {
          get().notify(
            state === "approved"
              ? "Glückwunsch – dein Profil ist jetzt verifiziert ✓"
              : `Verifizierung abgelehnt: ${note ?? "bitte Unterlagen prüfen"}`,
            "/verifizierung",
          );
        }
      },

      setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f } })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),

      notify: (text, href) =>
        set((s) => ({ notifications: [{ id: uid(), text, href, at: now(), read: false }, ...s.notifications].slice(0, 50) })),
      markNotificationsRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
    }),
    {
      name: "harem24-demo",
      version: 1,
      // Medien-Blob-URLs nicht persistieren (sie sind nach Reload ungültig).
      partialize: (s) => ({
        ...s,
        topUpOpen: false,
        hydrated: false,
        submissions: s.submissions.map((x) => ({ ...x, idFront: x.idFront ? "stored" : undefined, idBack: x.idBack ? "stored" : undefined, selfieVideo: x.selfieVideo ? "stored" : undefined, prostSchG: x.prostSchG ? "stored" : undefined })),
      }),
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Demo-Nachrichtenverlauf: eine gesperrte PPV-Nachricht, die die Anbieterin vorab hinterlegt hat (z. B. Begrüßungs-Paket). */
export function demoWelcomeFor(profileId: string): ChatMessage[] {
  const p = getProfile(profileId);
  if (!p) return [];
  return [
    {
      id: `welcome-${profileId}-${uid()}`,
      from: "them",
      kind: "text",
      auto: true,
      text: `Hi, ich bin ${p.displayName} 💋 Schön, dass du da bist. Schreib mir gern, wenn ich online bin, antworte ich persönlich.`,
      at: now(),
    },
    {
      id: `ppv-${profileId}-${uid()}`,
      from: "them",
      kind: "ppv",
      auto: true,
      text: "Exklusives Foto-Set für dich",
      tokens: 40,
      unlocked: false,
      at: now(),
    },
  ];
}
