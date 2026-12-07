"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_MUTUAL_INTEREST, DEMO_PROFILES, getProfile } from "./demo-data";
import { SUPER_LIKE_TOKENS } from "./config";
import {
  clientCancelRefund,
  endOf,
  overlaps,
  quote,
  RESPONSE_HOURS,
  type Booking,
  type LocationType,
} from "./bookings";
import { getProduct, subscriptionTokens, type ProductKind } from "./shop";
import { DEFAULT_HOME_FILTERS, matches, type HomeFilters } from "./filters";
import { PLUS_TOKENS } from "./extras";
import { activePromo } from "./trust";
import { BOOST_PACKAGES, type Boost, type BoostAudience, type BoostKind } from "./boost";
import type {
  ChatMessage,
  ChatPricing,
  PriceUnit,
  Review,
  Conversation,
  OfferType,
  Transaction,
  TxKind,
  User,
  AuthSession,
  SubPromo,
  DemoAccount,
  SecurityEvent,
  SecurityEventKind,
  VerificationSubmission,
} from "./types";

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const now = () => new Date().toISOString();

/** Geräteweite Einstellungen – alles andere gehört zum angemeldeten Konto */
const DEVICE_KEYS = new Set([
  "theme", "lang", "homeFilters", "ageVerified", "ageVerifiedVia", "hydrated", "topUpOpen", "filters",
  "accounts", "session", "authFails", "vaults", "securityLog", "user",
  // Demo-Moderation: Einreichungen & Meldungen landen in der (geräteweiten) Admin-Warteschlange
  "submissions", "reports",
]);
function pickPersonal(s: object): Partial<State> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s)) if (!DEVICE_KEYS.has(k) && typeof v !== "function") out[k] = v;
  return out as Partial<State>;
}
export function deviceLabel() {
  if (typeof navigator === "undefined") return "Server";
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Gerät";
  const br = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${br} auf ${os}`;
}
/** Sitzungs-Cookie ohne Ablaufdatum: der Browser löscht ihn beim Schließen (gilt für alle Tabs) */
const ALIVE = "h24_alive";
export function markTabSession() {
  try {
    document.cookie = `${ALIVE}=1; path=/; SameSite=Strict${location.protocol === "https:" ? "; Secure" : ""}`;
  } catch {
    /* Cookies gesperrt (z. B. eingebettete Vorschau) – dann gilt nur der Inaktivitäts-Timer */
  }
}
export function tabSessionAlive() {
  try {
    if (document.cookie.split("; ").includes(`${ALIVE}=1`)) return true;
    // Fehlt der Merker: nur abmelden, wenn Cookies hier überhaupt funktionieren (Probe schreiben/lesen)
    document.cookie = "h24_probe=1; path=/; SameSite=Strict";
    const works = document.cookie.includes("h24_probe=1");
    document.cookie = "h24_probe=; path=/; max-age=0";
    return !works;
  } catch {
    return true;
  }
}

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

export interface Payment {
  id: string;
  bookingId?: string;
  eur: number; // negativ = Belastung der Kund:in, positiv = Erstattung
  label: string;
  at: string;
}

export interface BookingInput {
  profileId: string;
  offer: OfferType;
  unit: PriceUnit;
  unitPrice: number;
  quantity: number;
  start: string;
  locationType: LocationType;
  locationText: string;
  message: string;
}

export interface Order {
  id: string;
  productId: string;
  variantId?: string;
  extras: string[];
  tokens: number;
  physical: boolean;
  status: "bezahlt" | "freigeschaltet" | "in_versand";
  at: string;
}

export interface MyContent {
  id: string;
  kind: "image" | "video";
  /** upload = hochgeladen, aufnahme = Stream-Aufnahme */
  source?: "upload" | "aufnahme";
  title: string;
  visibility: "public" | "abo" | "ppv";
  ppvTokens?: number;
  withCoPerformer: boolean;
  status: "in_pruefung" | "freigegeben";
  previewUrl?: string;
  at: string;
}

export interface MyProduct {
  id: string;
  kind: ProductKind;
  title: string;
  tokens: number;
  wearOptions: boolean;
  anonymousShipping: boolean;
  at: string;
}

export type ServiceKey = "erotik" | "begleitung" | "travel" | "sugar" | "videochat" | "chat" | "shop" | "abo";

export interface ProviderSettings {
  services: Record<ServiceKey, boolean>;
  live: boolean;
  liveMode: "free" | "private" | "exklusiv";
  privatePerMin: number;
  exclusivePerMin: number;
  chatPricing: ChatPricing;
  subscriptionEur: number;
  hourly: number;
  /* ───── Verfügbarkeit, Schutz & Marketing ───── */
  availableNowUntil?: string;
  hours: { day: number; from: string; to: string }[];
  photosVerifiedAt?: string;
  photoCheckSubmittedAt?: string;
  geoBlock: { cities: string[]; countries: string[] };
  bannedWords: string[];
  blurFace: boolean;
  recordLive: boolean;
  promos: SubPromo[];
  campaigns: Campaign[];
  traits: string[];
}

export interface Campaign {
  id: string;
  name: string; // z. B. „Instagram Bio“
  code: string; // ?c=code
  createdAt: string;
  clicks: number;
  signups: number;
}

export interface SavedSearch {
  id: string;
  name: string;
  filters: HomeFilters;
  createdAt: string;
  /** IDs, die beim letzten Ansehen schon Treffer waren – neue Treffer lösen eine Benachrichtigung aus */
  seen: string[];
  notify: boolean;
}

export interface ShowRequest {
  id: string;
  profileId: string;
  kind: "private" | "exklusiv" | "videochat";
  perMin: number;
  status: "angefragt";
  at: string;
}

export interface Tip {
  id: string;
  profileId: string;
  tokens: number;
  context: "profil" | "beitrag" | "story" | "nachricht" | "stream";
  message?: string;
  menuItem?: string;
  at: string;
}

export interface SafetyCheckin {
  id: string;
  place: string;
  until: string;
  status: "aktiv" | "sicher" | "alarm";
  at: string;
}

export interface BlacklistEntry {
  id: string;
  client: string;
  reason: string;
  details: string;
  status: "in_pruefung" | "freigegeben" | "abgelehnt" | "widersprochen";
  objection?: string;
  at: string;
  example?: boolean;
}

export type UserReview = Review & { profileId: string; bookingId: string };

type SpendResult = { ok: true } | { ok: false; reason: "insufficient" | "auth" | "limit" };

interface State {
  theme: "light" | "dark";
  setTheme: (t: "light" | "dark") => void;
  lang: "de" | "en";
  setLang: (l: "de" | "en") => void;
  homeFilters: HomeFilters;
  setHomeFilters: (f: Partial<HomeFilters>) => void;
  resetHomeFilters: () => void;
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
  reports: { id: string; profileId: string; reason: string; details: string; at: string; done?: boolean }[];
  submissions: VerificationSubmission[];
  filters: Filters;
  notifications: Notification[];
  topUpOpen: boolean;
  hydrated: boolean;
  bookings: Booking[];
  payments: Payment[];
  userReviews: UserReview[];
  /** Von Anbieter:innen gesperrte Kund:innen (profileId → clientId) */
  providerBlocks: { profileId: string; clientId: string }[];
  subscriptions: { profileId: string; until: string }[];
  orders: Order[];
  showRequests: ShowRequest[];
  provider: ProviderSettings;
  myContent: MyContent[];
  myProducts: MyProduct[];
  myBoosts: Boost[];
  tips: Tip[];
  recentlyViewed: string[];
  tickets: string[];
  reminders: string[];
  modelVote?: { month: string; profileId: string };
  pollVotes: Record<string, number>;
  likedPosts: string[];
  gifts: { id: string; profileId: string; wishId: string; at: string }[];
  plusUntil?: string;
  myTipMenu: { id: string; label: string; tokens: number }[];
  myTipGoal: { title: string; target: number };
  myTipFirst: number;
  myTours: { id: string; city: string; from: string; to: string }[];
  blacklist: BlacklistEntry[];
  trustedContact: { name: string; phone: string };
  checkins: SafetyCheckin[];
  vaultStories: string[];
  /** Story-IDs, die angesehen wurden */
  seenStories: string[];
  savedSearches: SavedSearch[];
  /** Selbst gesetztes Ausgabenlimit pro Kalendermonat (Tokens); null = kein Limit */
  spendLimit: number | null;
  /** Erhöhung/Aufhebung wird erst nach 24 h wirksam (Schutz vor Impulskäufen) */
  spendLimitPending: { value: number | null; effectiveAt: string } | null;
  spendNotice: string | null;
  snapshots: { id: string; profileId: string; at: string; variant: number }[];
  sneakPeeks: { profileId: string; until: string }[];

  /* ───── Konten & Sitzungen (Demo-Auth, siehe lib/auth) ───── */
  accounts: DemoAccount[];
  session: AuthSession | null;
  /** Fehlversuche je E-Mail (Sperre nach 5 Versuchen) */
  authFails: Record<string, { count: number; lockedUntil?: string }>;
  /** Persönliche Daten abgemeldeter Konten – nur nach Passwort-Login wieder geladen */
  vaults: Record<string, Partial<State>>;
  securityLog: Record<string, SecurityEvent[]>;

  setAgeVerified: (via: string) => void;
  saveSearch: (name: string, notify: boolean, filters?: HomeFilters) => void;
  removeSearch: (id: string) => void;
  markSearchSeen: (id: string, ids: string[]) => void;
  setSpendLimit: (tokens: number | null) => void;
  clearSpendNotice: () => void;
  buySnapshot: (profileId: string) => SpendResult;
  buySneakPeek: (profileId: string, tokens: number, seconds: number) => SpendResult;
  sendGift: (profileId: string, gift: { id: string; label: string; tokens: number }) => SpendResult;
  createAccount: (acc: DemoAccount) => void;
  updateAccount: (id: string, patch: Partial<DemoAccount>) => void;
  deleteAccount: (id: string) => void;
  /** Sitzung starten. `user` wird bei Supabase-Login übergeben (kein lokales Konto). */
  startSession: (accountId: string, opts: { remember: boolean; mfa: boolean; user?: User }) => void;
  touchSession: () => void;
  logout: (reason?: "logout" | "timeout" | "logout_all") => void;
  noteAuthFail: (email: string) => { lockedUntil?: string; remaining: number };
  clearAuthFails: (email: string) => void;
  logSecurity: (accountId: string, kind: SecurityEventKind) => void;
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

  requestBooking: (input: BookingInput) => { ok: true; id: string } | { ok: false; error: string };
  withdrawBooking: (id: string) => void;
  cancelBookingByClient: (id: string, reason: string) => void;
  providerDecide: (id: string, accept: boolean, reason?: string) => void;
  providerCancel: (id: string, reason: string) => void;
  completeBooking: (id: string) => void;
  sweepBookings: () => void;
  providerCheckIn: (id: string) => void;
  providerCheckOut: (id: string) => void;
  providerSOS: (id: string) => void;
  addReview: (bookingId: string, rating: number, text: string) => void;
  providerBlockClient: (profileId: string, clientId: string) => void;
  subscribe: (profileId: string) => SpendResult;
  isSubscribed: (profileId: string) => boolean;
  buyProduct: (productId: string, variantId: string | undefined, extras: string[]) => SpendResult;
  requestShow: (profileId: string, kind: "private" | "exklusiv" | "videochat") => void;
  buyBoost: (input: { kind: BoostKind; hours: number; city?: string; audience: BoostAudience; startsAt?: string }) => SpendResult;
  markStorySeen: (storyId: string) => void;
  sendTip: (t: Omit<Tip, "id" | "at">, convId?: string) => SpendResult;
  markViewed: (profileId: string) => void;
  buyTicket: (slotId: string, profileId: string, tokens: number, title: string) => SpendResult;
  toggleReminder: (slotId: string) => void;
  voteModel: (profileId: string) => void;
  votePoll: (postId: string, option: number) => void;
  toggleLikePost: (postId: string) => void;
  giftWish: (profileId: string, wishId: string, eur: number, title: string) => SpendResult;
  subscribePlan: (profileId: string, months: number, trial: boolean) => SpendResult;
  buyPlus: () => SpendResult;
  setTipMenu: (m: State["myTipMenu"]) => void;
  setTipGoal: (g: State["myTipGoal"]) => void;
  setTipFirst: (tokens: number) => void;
  addTour: (t: { city: string; from: string; to: string }) => void;
  removeTour: (id: string) => void;
  addBlacklist: (e: { client: string; reason: string; details: string }) => void;
  /** Widerspruch der betroffenen Person: Eintrag ist sofort ausgeblendet, bis die Moderation neu entscheidet */
  objectBlacklist: (id: string, statement: string) => void;
  setTrustedContact: (c: { name: string; phone: string }) => void;
  startCheckin: (place: string, until: string) => void;
  confirmSafe: (id: string) => void;
  sweepCheckins: () => void;
  vaultToStory: (contentId: string) => void;
  setProvider: (patch: Partial<ProviderSettings>) => void;
  addContent: (c: Omit<MyContent, "id" | "at" | "status">) => void;
  addMyProduct: (p: Omit<MyProduct, "id" | "at">) => void;
  removeMyProduct: (id: string) => void;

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
      theme: "light",
      setTheme: (theme) => set({ theme }),
      lang: "de",
      setLang: (lang) => set({ lang }),
      homeFilters: DEFAULT_HOME_FILTERS,
      setHomeFilters: (f) => set((s) => ({ homeFilters: { ...s.homeFilters, ...f } })),
      resetHomeFilters: () => set((s) => ({ homeFilters: { ...DEFAULT_HOME_FILTERS, country: s.homeFilters.country, city: s.homeFilters.city } })),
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
      bookings: [],
      payments: [],
      userReviews: [],
      providerBlocks: [],
      subscriptions: [],
      orders: [],
      showRequests: [],
      provider: {
        services: { erotik: true, begleitung: true, travel: false, sugar: false, videochat: true, chat: true, shop: true, abo: true },
        live: false,
        liveMode: "free",
        privatePerMin: 40,
        exclusivePerMin: 80,
        chatPricing: { mode: "free" },
        subscriptionEur: 9.99,
        hourly: 250,
        hours: [1, 2, 3, 4, 5].map((day) => ({ day, from: "18:00", to: "23:00" })),
        geoBlock: { cities: [], countries: [] },
        bannedWords: [],
        blurFace: false,
        recordLive: true,
        promos: [],
        campaigns: [],
        traits: [],
      },
      myContent: [],
      myProducts: [],
      myBoosts: [],
      tips: [],
      recentlyViewed: [],
      tickets: [],
      reminders: [],
      pollVotes: {},
      likedPosts: [],
      gifts: [],
      myTipMenu: [
        { id: "m1", label: "Wunschfoto", tokens: 20 },
        { id: "m2", label: "Persönlicher Gruß", tokens: 30 },
      ],
      myTipGoal: { title: "Neues Outfit für den Stream", target: 300 },
      myTipFirst: 0,
      myTours: [],
      blacklist: [
        { id: "bl-ex1", client: "kunde_8812", reason: "Nicht erschienen", details: "Termin bestätigt, Hotel gebucht, nicht erschienen und nicht abgesagt.", status: "freigegeben", at: new Date(Date.now() - 6 * 864e5).toISOString(), example: true },
        { id: "bl-ex2", client: "m_rhein", reason: "Grenzen missachtet", details: "Hat wiederholt No-Gos ignoriert, Termin abgebrochen.", status: "freigegeben", at: new Date(Date.now() - 20 * 864e5).toISOString(), example: true },
      ],
      trustedContact: { name: "", phone: "" },
      checkins: [],
      vaultStories: [],
      seenStories: [],

      accounts: [],
      session: null,
      authFails: {},
      vaults: {},
      securityLog: {},
      savedSearches: [],
      spendLimit: null,
      spendLimitPending: null,
      spendNotice: null,
      snapshots: [],
      sneakPeeks: [],

      saveSearch: (name, notify, filters) =>
        set((s) => {
          const f = filters ?? s.homeFilters;
          const seen = DEMO_PROFILES.filter((p) => matches(p, f)).map((p) => p.id);
          const item: SavedSearch = { id: uid(), name: name.trim().slice(0, 40) || "Meine Suche", filters: f, createdAt: now(), seen, notify };
          return { savedSearches: [item, ...s.savedSearches].slice(0, 10) };
        }),
      removeSearch: (id) => set((s) => ({ savedSearches: s.savedSearches.filter((x) => x.id !== id) })),
      markSearchSeen: (id, ids) => set((s) => ({ savedSearches: s.savedSearches.map((x) => (x.id === id ? { ...x, seen: [...new Set([...x.seen, ...ids])] } : x)) })),
      setSpendLimit: (tokens) =>
        set((s) => {
          const next = tokens && tokens > 0 ? Math.round(tokens) : null;
          const loosening = s.spendLimit !== null && (next === null || next > s.spendLimit);
          // Senken oder erstmals setzen: sofort. Erhöhen oder aufheben: erst nach 24 Stunden.
          if (!loosening) return { spendLimit: next, spendLimitPending: null };
          return { spendLimitPending: { value: next, effectiveAt: new Date(Date.now() + 864e5).toISOString() } };
        }),
      clearSpendNotice: () => set({ spendNotice: null }),
      buySnapshot: (profileId) => {
        const p = getProfile(profileId);
        const r = get().spend(15, "tip", `Snapshot aus der Live-Show von ${p?.displayName ?? ""}`, profileId);
        if (r.ok) set((s) => ({ snapshots: [{ id: uid(), profileId, at: now(), variant: 40 + s.snapshots.length }, ...s.snapshots] }));
        return r;
      },
      buySneakPeek: (profileId, tokens, seconds) => {
        const p = getProfile(profileId);
        const r = get().spend(tokens, "private_show", `Sneak Peek in die Private Show von ${p?.displayName ?? ""}`, profileId);
        if (r.ok) set((s) => ({ sneakPeeks: [{ profileId, until: new Date(Date.now() + seconds * 1000).toISOString() }, ...s.sneakPeeks.filter((x) => x.profileId !== profileId)] }));
        return r;
      },
      sendGift: (profileId, gift) => {
        const p = getProfile(profileId);
        return get().spend(gift.tokens, "tip", `Geschenk „${gift.label}“ an ${p?.displayName ?? ""}`, profileId);
      },

      setAgeVerified: (via) => set({ ageVerified: true, ageVerifiedVia: via }),

      createAccount: (acc) => {
        set((s) => ({ accounts: [...s.accounts.filter((a) => a.id !== acc.id), acc] }));
        get().logSecurity(acc.id, "registered");
      },
      updateAccount: (id, patch) => set((s) => ({ accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),
      deleteAccount: (id) => {
        const email = get().accounts.find((a) => a.id === id)?.email;
        if (get().session?.accountId === id) get().logout("logout");
        set((s) => {
          const vaults = { ...s.vaults };
          const securityLog = { ...s.securityLog };
          const authFails = { ...s.authFails };
          delete vaults[id];
          delete securityLog[id];
          if (email) delete authFails[email]; // auch die E-Mail im Fehlversuch-Zähler entfernen
          return { accounts: s.accounts.filter((a) => a.id !== id), vaults, securityLog, authFails };
        });
        // Sitzungs-Merker und Cookie vom Gerät entfernen – nach der Löschung bleibt nichts zurück
        try {
          ["h24-live-notified", "h24-reminded"].forEach((k) => sessionStorage.removeItem(k));
          document.cookie = "h24_alive=; path=/; max-age=0";
        } catch {
          /* Speicher gesperrt */
        }
      },
      startSession: (accountId, { remember, mfa, user }) => {
        const acc = get().accounts.find((a) => a.id === accountId);
        const u = user ?? acc?.user;
        if (!u) return;
        if (get().session) get().logout("logout");
        const init = useStore.getInitialState();
        const restored = get().vaults[accountId];
        const fresh = !restored;
        set({
          ...pickPersonal(init),
          ...(restored ?? {}),
          user: u,
          session: { id: uid(), accountId, startedAt: now(), lastActive: now(), remember, mfa, device: deviceLabel() },
        });
        markTabSession();
        get().logSecurity(accountId, "login");
        if (fresh) {
          set((s) => ({ balance: 50, transactions: [{ id: uid(), kind: "topup", tokens: 50, label: "Willkommensbonus (Demo)", at: now() }, ...s.transactions] }));
          get().notify("Willkommen bei Harem24! 50 Start-Tokens wurden gutgeschrieben (Demo).", "/wallet");
        }
      },
      touchSession: () => set((s) => (s.session ? { session: { ...s.session, lastActive: now() } } : {})),
      logout: (reason = "logout") => {
        const s = get();
        const id = s.session?.accountId;
        if (id) {
          get().logSecurity(id, reason);
          const snapshot = pickPersonal(get());
          set((st) => ({
            vaults: { ...st.vaults, [id]: snapshot },
            accounts: st.accounts.map((a) => (a.id === id && st.user ? { ...a, user: st.user } : a)),
          }));
        }
        // Persönliche Daten vom Gerät nehmen, damit die nächste Person nichts sieht
        set({ ...pickPersonal(useStore.getInitialState()), user: null, session: null });
      },
      noteAuthFail: (email) => {
        const key = email.trim().toLowerCase();
        const cur = get().authFails[key] ?? { count: 0 };
        const count = cur.count + 1;
        // ab 5 Fehlversuchen: 15 min Sperre, danach je weiterem Fehlversuch doppelt so lang (max. 24 h)
        const lockedUntil = count >= 5 ? new Date(Date.now() + Math.min(24 * 60, 15 * 2 ** (count - 5)) * 60_000).toISOString() : undefined;
        set((s) => ({ authFails: { ...s.authFails, [key]: { count, lockedUntil } } }));
        const acc = get().accounts.find((a) => a.email === key);
        if (acc) get().logSecurity(acc.id, lockedUntil ? "locked" : "login_failed");
        return { lockedUntil, remaining: Math.max(0, 5 - count) };
      },
      clearAuthFails: (email) =>
        set((s) => {
          const authFails = { ...s.authFails };
          delete authFails[email.trim().toLowerCase()];
          return { authFails };
        }),
      logSecurity: (accountId, kind) =>
        set((s) => ({
          securityLog: { ...s.securityLog, [accountId]: [{ id: uid(), kind, at: now(), device: deviceLabel() }, ...(s.securityLog[accountId] ?? [])].slice(0, 50) },
        })),

      updateUser: (patch) =>
        set((s) => {
          if (!s.user) return {};
          const user = { ...s.user, ...patch };
          return { user, accounts: s.accounts.map((a) => (a.id === s.session?.accountId ? { ...a, user, username: user.username } : a)) };
        }),

      topUp: (tokens, label) =>
        set((s) => ({
          balance: s.balance + tokens,
          transactions: [{ id: uid(), kind: "topup", tokens, label, at: now() }, ...s.transactions],
        })),

      spend: (tokens, kind, label, profileId) => {
        const s = get();
        if (!s.user) return { ok: false, reason: "auth" };
        if (s.spendLimitPending && new Date(s.spendLimitPending.effectiveAt).getTime() <= Date.now()) {
          set({ spendLimit: s.spendLimitPending.value, spendLimitPending: null });
          return get().spend(tokens, kind, label, profileId);
        }
        if (s.spendLimit) {
          const month = new Date().toISOString().slice(0, 7);
          const spent = s.transactions.filter((t) => t.tokens < 0 && t.at.slice(0, 7) === month).reduce((a, t) => a - t.tokens, 0);
          if (spent + tokens > s.spendLimit) {
            set({ spendNotice: `Dein Monatslimit von ${s.spendLimit} Tokens ist erreicht (bisher ${spent} ausgegeben). Du kannst es im Konto ändern – eine Erhöhung gilt erst nach 24 Stunden.` });
            return { ok: false, reason: "limit" };
          }
        }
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

      requestBooking: (input) => {
        const s = get();
        const u = s.user;
        if (!u) return { ok: false, error: "Bitte anmelden." };
        const p = getProfile(input.profileId);
        if (!p) return { ok: false, error: "Profil nicht gefunden." };
        if (s.blocked.includes(p.id)) return { ok: false, error: "Profil ist blockiert." };
        if (s.providerBlocks.some((x) => x.profileId === p.id && x.clientId === u.id))
          return { ok: false, error: `${p.displayName} nimmt keine Anfragen von dir an.` };
        const start = new Date(input.start);
        if (Number.isNaN(start.getTime()) || start.getTime() < Date.now() + 2 * 3.6e6)
          return { ok: false, error: "Der Termin muss mindestens 2 Stunden in der Zukunft liegen." };
        const end = endOf(input.start, input.unit, input.quantity);
        const clash = s.bookings.find(
          (b) => b.profileId === p.id && (b.status === "requested" || b.status === "accepted") && overlaps(b, { start: input.start, end }),
        );
        if (clash) return { ok: false, error: "Für diesen Zeitraum hast du bereits eine offene Anfrage." };
        const q = quote(input.unitPrice, input.unit, input.quantity);
        const id = uid();
        const booking: Booking = {
          id,
          profileId: p.id,
          clientId: u.id,
          clientName: u.username,
          offer: input.offer,
          unit: input.unit,
          quantity: input.quantity,
          start: input.start,
          end,
          locationType: input.locationType,
          locationText: input.locationText,
          message: input.message,
          priceEur: q.total,
          depositEur: q.deposit,
          depositState: "authorized",
          status: "requested",
          createdAt: now(),
          respondBy: new Date(Date.now() + RESPONSE_HOURS * 3.6e6).toISOString(),
        };
        set((st) => ({
          bookings: [booking, ...st.bookings],
          payments: [{ id: uid(), bookingId: id, eur: -q.deposit, label: `Anzahlung reserviert – ${p.displayName}`, at: now() }, ...st.payments],
        }));
        get().notify(`Anfrage an ${p.displayName} gesendet. Antwort spätestens in ${RESPONSE_HOURS} Std.`, "/buchungen");
        return { ok: true, id };
      },

      withdrawBooking: (id) => {
        const b = get().bookings.find((x) => x.id === id);
        if (!b || b.status !== "requested") return;
        set((st) => ({
          bookings: st.bookings.map((x) => (x.id === id ? { ...x, status: "withdrawn", depositState: "released", refundEur: x.depositEur, decidedAt: now() } : x)),
          payments: [{ id: uid(), bookingId: id, eur: b.depositEur, label: "Reservierung aufgehoben (zurückgezogen)", at: now() }, ...st.payments],
        }));
      },

      cancelBookingByClient: (id, reason) => {
        const b = get().bookings.find((x) => x.id === id);
        if (!b || b.status !== "accepted") return;
        const { refund, free } = clientCancelRefund(b);
        set((st) => ({
          bookings: st.bookings.map((x) =>
            x.id === id ? { ...x, status: "cancelled_client", depositState: free ? "refunded" : "forfeited", refundEur: refund, cancelReason: reason, decidedAt: now() } : x,
          ),
          payments: refund
            ? [{ id: uid(), bookingId: id, eur: refund, label: "Anzahlung erstattet (Storno)", at: now() }, ...st.payments]
            : st.payments,
        }));
        get().notify(free ? "Buchung storniert – Anzahlung wird vollständig erstattet." : "Buchung storniert – Anzahlung wird als Storno-Gebühr einbehalten.", "/buchungen");
      },

      providerDecide: (id, accept, reason) => {
        const b = get().bookings.find((x) => x.id === id);
        if (!b || b.status !== "requested") return;
        const p = getProfile(b.profileId);
        set((st) => ({
          bookings: st.bookings.map((x) =>
            x.id === id
              ? accept
                ? { ...x, status: "accepted", depositState: "captured", decidedAt: now() }
                : { ...x, status: "declined", depositState: "released", refundEur: x.depositEur, declineReason: reason, decidedAt: now() }
              : x,
          ),
          payments: accept
            ? st.payments
            : [{ id: uid(), bookingId: id, eur: b.depositEur, label: "Reservierung aufgehoben (abgelehnt)", at: now() }, ...st.payments],
        }));
        get().notify(
          accept ? `${p?.displayName} hat deinen Termin bestätigt! 🎉` : `${p?.displayName} kann den Termin leider nicht wahrnehmen.${reason ? ` „${reason}“` : ""}`,
          "/buchungen",
        );
        if (accept) {
          const conv = get().ensureConversation(b.profileId);
          set((st) => ({
            conversations: st.conversations.map((c) =>
              c.id === conv
                ? { ...c, messages: [...c.messages, { id: uid(), from: "system", kind: "system", text: `Termin am ${new Date(b.start).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })} bestätigt. Treffpunkt-Details bitte hier im Chat abstimmen.`, at: now() }] }
                : c,
            ),
          }));
        }
      },

      providerCancel: (id, reason) => {
        const b = get().bookings.find((x) => x.id === id);
        if (!b || b.status !== "accepted") return;
        set((st) => ({
          bookings: st.bookings.map((x) => (x.id === id ? { ...x, status: "cancelled_provider", depositState: "refunded", refundEur: x.depositEur, cancelReason: reason, decidedAt: now() } : x)),
          payments: [{ id: uid(), bookingId: id, eur: b.depositEur, label: "Anzahlung erstattet (Absage Anbieter:in)", at: now() }, ...st.payments],
        }));
        get().notify(`Dein Termin wurde von ${getProfile(b.profileId)?.displayName} abgesagt. Die Anzahlung wird voll erstattet.`, "/buchungen");
      },

      completeBooking: (id) => {
        const b = get().bookings.find((x) => x.id === id);
        if (!b || b.status !== "accepted" || new Date(b.start).getTime() > Date.now()) return;
        set((st) => ({ bookings: st.bookings.map((x) => (x.id === id ? { ...x, status: "completed", depositState: "paid_out" } : x)) }));
      },

      /** Fristen prüfen: unbeantwortete Anfragen verfallen, vergangene Termine werden 24 h nach Ende abgeschlossen. */
      sweepBookings: () => {
        const t = Date.now();
        const s = get();
        const expired = s.bookings.filter((b) => b.status === "requested" && new Date(b.respondBy).getTime() < t);
        const done = s.bookings.filter((b) => b.status === "accepted" && new Date(b.end).getTime() + 864e5 < t);
        if (!expired.length && !done.length) return;
        set((st) => ({
          bookings: st.bookings.map((b) =>
            expired.some((e) => e.id === b.id)
              ? { ...b, status: "expired", depositState: "released", refundEur: b.depositEur }
              : done.some((d) => d.id === b.id)
                ? { ...b, status: "completed", depositState: "paid_out" }
                : b,
          ),
          payments: [
            ...expired.map((b) => ({ id: uid(), bookingId: b.id, eur: b.depositEur, label: "Reservierung aufgehoben (keine Antwort)", at: now() })),
            ...st.payments,
          ],
        }));
      },

      providerCheckIn: (id) => set((st) => ({ bookings: st.bookings.map((b) => (b.id === id ? { ...b, providerCheckIn: now() } : b)) })),
      providerCheckOut: (id) => set((st) => ({ bookings: st.bookings.map((b) => (b.id === id ? { ...b, providerCheckOut: now() } : b)) })),
      providerSOS: (id) => {
        // Produktion: stiller Alarm an Safety-Team + Notfallkontakt (SMS) mit Termin-Ort & Kund:innen-ID.
        set((st) => ({ reports: [{ id: uid(), profileId: st.bookings.find((b) => b.id === id)?.profileId ?? "", reason: "NOTFALL – stiller Alarm (Zwang/Gefahr)", details: `Buchung ${id}`, at: now() }, ...st.reports] }));
      },

      addReview: (bookingId, rating, text) => {
        const b = get().bookings.find((x) => x.id === bookingId);
        const u = get().user;
        if (!b || !u || b.status !== "completed" || b.reviewed) return;
        set((st) => ({
          userReviews: [{ id: uid(), profileId: b.profileId, bookingId, author: u.username, rating, text, date: now(), verifiedBooking: true }, ...st.userReviews],
          bookings: st.bookings.map((x) => (x.id === bookingId ? { ...x, reviewed: true } : x)),
        }));
      },

      providerBlockClient: (profileId, clientId) =>
        set((st) => ({
          providerBlocks: st.providerBlocks.some((x) => x.profileId === profileId && x.clientId === clientId)
            ? st.providerBlocks
            : [...st.providerBlocks, { profileId, clientId }],
        })),

      subscribe: (profileId) => {
        const p = getProfile(profileId);
        if (!p) return { ok: true };
        if (get().isSubscribed(profileId)) return { ok: true };
        const r = get().spend(subscriptionTokens(p.subscriptionEur), "subscription", `Abo ${p.displayName} (1 Monat)`, profileId);
        if (r.ok) {
          const until = new Date(Date.now() + 30 * 864e5).toISOString();
          set((st) => ({ subscriptions: [...st.subscriptions.filter((x) => x.profileId !== profileId), { profileId, until }] }));
          get().notify(`Du hast ${p.displayName} abonniert – alle exklusiven Inhalte sind freigeschaltet.`);
        }
        return r;
      },

      isSubscribed: (profileId) => get().subscriptions.some((x) => x.profileId === profileId && new Date(x.until).getTime() > Date.now()),

      buyProduct: (productId, variantId, extras) => {
        const pr = getProduct(productId);
        if (!pr) return { ok: true };
        const v = pr.variants.find((x) => x.id === variantId);
        const ex = pr.extras.filter((x) => extras.includes(x.id));
        const total = pr.tokens + (v?.extraTokens ?? 0) + ex.reduce((a, x) => a + x.extraTokens, 0) + pr.shippingTokens;
        const r = get().spend(total, "shop_order", `${pr.title} (${getProfile(pr.profileId)?.displayName})`, pr.profileId);
        if (r.ok) {
          set((st) => ({
            orders: [
              { id: uid(), productId, variantId, extras, tokens: total, physical: pr.physical, status: pr.physical ? "bezahlt" : "freigeschaltet", at: now() },
              ...st.orders,
            ],
          }));
          get().notify(pr.physical ? "Bestellung bezahlt – Versand erfolgt anonym über Harem24." : "Gekauft – der Inhalt ist freigeschaltet.");
        }
        return r;
      },

      requestShow: (profileId, kind) => {
        const p = getProfile(profileId);
        if (!p) return;
        const perMin = kind === "exklusiv" ? p.privateShowPerMinute * 2 : p.privateShowPerMinute;
        set((st) => ({ showRequests: [{ id: uid(), profileId, kind, perMin, status: "angefragt", at: now() }, ...st.showRequests] }));
        const label = kind === "private" ? "Private Show" : kind === "exklusiv" ? "Exklusiv-Show" : "1:1-Videochat";
        get().notify(`${label} bei ${p.displayName} angefragt. Abgerechnet wird erst, wenn sie annimmt.`);
      },

      buyBoost: ({ kind, hours, city, audience, startsAt }) => {
        const tokens = BOOST_PACKAGES[kind].tokens[hours];
        const start = startsAt && new Date(startsAt).getTime() > Date.now() ? startsAt : now();
        const r = get().spend(tokens, "boost", `${BOOST_PACKAGES[kind].title} (${hours} Std.)`);
        if (r.ok) {
          const b: Boost = {
            id: uid(),
            kind,
            hours,
            city,
            audience,
            startsAt: start,
            endsAt: new Date(new Date(start).getTime() + hours * 3.6e6).toISOString(),
            tokens,
            createdAt: now(),
            stats: { views: 0, clicks: 0, chats: 0, revenueTokens: 0 },
          };
          set((st) => ({ myBoosts: [b, ...st.myBoosts] }));
          get().notify(`${BOOST_PACKAGES[kind].title} ${start === b.createdAt ? "läuft ab sofort" : `startet am ${new Date(start).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}`}.`, "/anbieter");
        }
        return r;
      },

      markStorySeen: (storyId) => set((st) => (st.seenStories.includes(storyId) ? {} : { seenStories: [...st.seenStories, storyId].slice(-500) })),

      setProvider: (patch) => set((st) => ({ provider: { ...st.provider, ...patch } })),
      addContent: (c) => set((st) => ({ myContent: [{ ...c, id: uid(), at: now(), status: "in_pruefung" }, ...st.myContent] })),
      addMyProduct: (pr) => set((st) => ({ myProducts: [{ ...pr, id: uid(), at: now() }, ...st.myProducts] })),
      removeMyProduct: (id) => set((st) => ({ myProducts: st.myProducts.filter((x) => x.id !== id) })),

      sendTip: (t, convId) => {
        const p = getProfile(t.profileId);
        if (!p) return { ok: true };
        const r = get().spend(t.tokens, "tip", `Trinkgeld an ${p.displayName}${t.menuItem ? ` – ${t.menuItem}` : ""}`, t.profileId);
        if (r.ok) {
          set((st) => ({ tips: [{ ...t, id: uid(), at: now() }, ...st.tips].slice(0, 500) }));
          const cid = convId ?? (t.context === "nachricht" ? get().ensureConversation(t.profileId) : undefined);
          if (cid) get().sendMessage(cid, { kind: "tip", tokens: t.tokens, text: t.message || t.menuItem });
        }
        return r;
      },

      markViewed: (profileId) => set((st) => ({ recentlyViewed: [profileId, ...st.recentlyViewed.filter((x) => x !== profileId)].slice(0, 30) })),

      buyTicket: (slotId, profileId, tokens, title) => {
        if (get().tickets.includes(slotId)) return { ok: true };
        const r = get().spend(tokens, "ticket", `Ticket: ${title} (${getProfile(profileId)?.displayName})`, profileId);
        if (r.ok) {
          set((st) => ({ tickets: [...st.tickets, slotId], reminders: st.reminders.includes(slotId) ? st.reminders : [...st.reminders, slotId] }));
          get().notify(`Ticket gekauft: ${title}. Wir erinnern dich zum Start.`);
        }
        return r;
      },

      toggleReminder: (slotId) => set((st) => ({ reminders: st.reminders.includes(slotId) ? st.reminders.filter((x) => x !== slotId) : [...st.reminders, slotId] })),

      voteModel: (profileId) => {
        const month = new Date().toISOString().slice(0, 7);
        if (get().modelVote?.month === month) return;
        set({ modelVote: { month, profileId } });
        get().notify(`Danke! Deine Stimme für ${getProfile(profileId)?.displayName} als Model des Monats ist gezählt.`);
      },

      votePoll: (postId, option) => set((st) => (postId in st.pollVotes ? {} : { pollVotes: { ...st.pollVotes, [postId]: option } })),
      toggleLikePost: (postId) => set((st) => ({ likedPosts: st.likedPosts.includes(postId) ? st.likedPosts.filter((x) => x !== postId) : [...st.likedPosts, postId] })),

      giftWish: (profileId, wishId, eur, title) => {
        const r = get().spend(Math.round(eur * 10), "gift", `Geschenk: ${title} (${getProfile(profileId)?.displayName})`, profileId);
        if (r.ok) {
          set((st) => ({ gifts: [{ id: uid(), profileId, wishId, at: now() }, ...st.gifts] }));
          get().notify(`Dein Geschenk „${title}“ wird anonym über Harem24 versendet.`);
        }
        return r;
      },

      subscribePlan: (profileId, months, trial) => {
        const p = getProfile(profileId);
        if (!p) return { ok: true };
        if (get().isSubscribed(profileId)) return { ok: true };
        if (!trial) {
          const plan = [0, 0, 0.1, 0.1, 0.1, 0.1, 0.2][months] ?? 0;
          // Abo-Aktion der Anbieterin: Rabatt auf den ersten Monat (nur beim Monatsabo)
          const promo = months === 1 ? activePromo(p, get().subscriptions, profileId) : undefined;
          const tokens = Math.round(subscriptionTokens(p.subscriptionEur) * months * (1 - plan) * (promo ? 1 - promo.percent / 100 : 1));
          const r = get().spend(tokens, "subscription", `Abo ${p.displayName} (${months} Monat${months > 1 ? "e" : ""})${promo ? ` · Aktion −${promo.percent} %` : ""}`, profileId);
          if (!r.ok) return r;
        }
        const until = new Date(Date.now() + (trial ? 7 : 30 * months) * 864e5).toISOString();
        set((st) => ({ subscriptions: [...st.subscriptions.filter((x) => x.profileId !== profileId), { profileId, until }] }));
        get().notify(trial ? `Probe-Abo bei ${p.displayName} aktiv – 7 Tage kostenlos, endet automatisch.` : `Du hast ${p.displayName} für ${months} Monat${months > 1 ? "e" : ""} abonniert.`);
        return { ok: true };
      },

      buyPlus: () => {
        const r = get().spend(PLUS_TOKENS, "plus", "Plus-Mitgliedschaft (1 Monat)");
        if (r.ok) {
          const base = Math.max(Date.now(), new Date(get().plusUntil ?? 0).getTime());
          set((st) => ({ plusUntil: new Date(base + 30 * 864e5).toISOString(), user: st.user ? { ...st.user, premium: true } : st.user }));
          get().notify("Willkommen bei Plus: werbefrei, Inkognito-Modus und Vorabzugang sind aktiv.");
        }
        return r;
      },

      setTipMenu: (myTipMenu) => set({ myTipMenu }),
      setTipGoal: (myTipGoal) => set({ myTipGoal }),
      setTipFirst: (myTipFirst) => set({ myTipFirst }),
      addTour: (t) => set((st) => ({ myTours: [...st.myTours, { ...t, id: uid() }].sort((a, b) => a.from.localeCompare(b.from)) })),
      removeTour: (id) => set((st) => ({ myTours: st.myTours.filter((x) => x.id !== id) })),
      addBlacklist: (e) => set((st) => ({ blacklist: [{ ...e, id: uid(), status: "in_pruefung", at: now() }, ...st.blacklist] })),
      objectBlacklist: (id, statement) => {
        set((st) => ({ blacklist: st.blacklist.map((b) => (b.id === id && (b.status === "in_pruefung" || b.status === "freigegeben") ? { ...b, status: "widersprochen", objection: statement.slice(0, 1000) } : b)) }));
        const s = get().session;
        if (s) get().logSecurity(s.accountId, "warning_objection");
      },
      setTrustedContact: (trustedContact) => set({ trustedContact }),
      startCheckin: (place, until) => set((st) => ({ checkins: [{ id: uid(), place, until, status: "aktiv", at: now() }, ...st.checkins] })),
      confirmSafe: (id) => set((st) => ({ checkins: st.checkins.map((c) => (c.id === id ? { ...c, status: "sicher" } : c)) })),
      sweepCheckins: () => {
        const due = get().checkins.filter((c) => c.status === "aktiv" && new Date(c.until).getTime() + 15 * 6e4 < Date.now());
        if (!due.length) return;
        set((st) => ({ checkins: st.checkins.map((c) => (due.some((d) => d.id === c.id) ? { ...c, status: "alarm" } : c)) }));
        const tc = get().trustedContact;
        due.forEach((c) => get().notify(`⚠️ Keine Rückmeldung nach Termin „${c.place}“ – Alarm an ${tc.name || "deine Vertrauensperson"} gesendet (Demo).`, "/anbieter"));
      },
      vaultToStory: (contentId) => set((st) => (st.vaultStories.includes(contentId) ? {} : { vaultStories: [...st.vaultStories, contentId] })),

      setFilters: (f) => set((s) => ({ filters: { ...s.filters, ...f } })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),

      notify: (text, href) =>
        set((s) => ({ notifications: [{ id: uid(), text, href, at: now(), read: false }, ...s.notifications].slice(0, 50) })),
      markNotificationsRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
    }),
    {
      name: "harem24-demo",
      version: 1,
      // Neue Felder in verschachtelten Objekten (z. B. provider.services) mit Defaults auffüllen
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, homeFilters: { ...current.homeFilters, ...(p.homeFilters ?? {}) }, provider: { ...current.provider, ...(p.provider ?? {}), services: { ...current.provider.services, ...(p.provider?.services ?? {}) } } };
      },
      // Medien-Blob-URLs nicht persistieren (sie sind nach Reload ungültig).
      partialize: (s) => ({
        ...s,
        topUpOpen: false,
        hydrated: false,
        myContent: s.myContent.map((c) => ({ ...c, previewUrl: undefined })),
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
