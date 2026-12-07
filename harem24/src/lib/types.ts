export type Gender = "frau" | "mann" | "divers" | "paar";

export type OfferType = "erotik" | "begleitung" | "travel" | "sugar";

/** Profiltyp – ein Profil kann mehrere haben */
export type ProfileKind = "escort" | "pornostar" | "creator" | "videochat";
export const PROFILE_KINDS: ProfileKind[] = ["escort", "pornostar", "creator", "videochat"];

export type LiveStatus = "live" | "online" | "available_today" | "traveling" | "offline";

export type PriceUnit =
  | "stunde"
  | "abend"
  | "nacht"
  | "wochenende"
  | "reise"
  | "monat";

export type ChatPricing =
  | { mode: "free" }
  | { mode: "per_message"; tokens: number }
  | { mode: "per_minute"; tokens: number };

export interface PriceItem {
  offer: OfferType;
  unit: PriceUnit;
  eur: number;
}

export interface SubPromo {
  id: string;
  audience: "neu" | "rueckkehr" | "alle";
  percent: number; // 10–80
  until: string;
  maxUses?: number;
  used?: number;
}

export interface Review {
  id: string;
  author: string;
  rating: number; // 1–5
  text: string;
  date: string; // ISO
  verifiedBooking: boolean;
}

export interface Profile {
  id: string;
  slug: string;
  displayName: string;
  age: number;
  gender: Gender;
  city: string;
  region: string;
  lat: number;
  lng: number;
  languages: string[];
  headline: string;
  about: string;
  offers: OfferType[];
  /** Escort, Pornostar (mit Nachweis), Kreator:in (Abo/Content), Videochat */
  kinds: ProfileKind[];
  prices: PriceItem[];
  looks: {
    heightCm: number;
    figure: string;
    hair: string;
    eyes: string;
  };
  likes: string[];
  noGos: string[];
  status: LiveStatus;
  travelDestination?: string;
  availableFrom?: string; // ISO, für Countdown "heute ab …"
  viewers?: number; // nur wenn live
  verified: boolean;
  vip: boolean;
  chatPricing: ChatPricing;
  privateShowPerMinute: number; // Tokens
  subscriptionEur: number;
  hue: number; // für generierte Platzhalter-Visuals
  galleryCount: number;
  lockedCount: number;
  reviews: Review[];
  /** Mitglied seit (für „Neu“) */
  joinedAt: string;
  hasVideo: boolean;
  /** unabhängig (ohne Agentur) */
  independent: boolean;
  origin: string;
  travelRange: "lokal" | "europa" | "weltweit";
  /** Wöchentliche Arbeitszeiten (0 = Sonntag); `to` < `from` = über Mitternacht */
  hours: { day: number; from: string; to: string }[];
  /** „Jetzt verfügbar“ – von der Anbieterin selbst gesetzt, läuft automatisch ab */
  availableNowUntil?: string;
  /** Aus echten Daten berechnet: Median der ersten Antwort in Minuten (letzte 30 Tage) */
  responseMinutes: number;
  /** Zuverlässigkeit der letzten 90 Tage */
  reliability: { bookings: number; providerCancels: number };
  /** Letzte Prüfung der Fotos per Live-Selfie durch die Moderation */
  photosVerifiedAt: string;
  /** Merkmale für Filter (Tattoos, Piercings, Nichtraucher:in …) */
  traits: string[];
  /** Für Besucher:innen aus diesen Städten/Ländern unsichtbar */
  geoBlock?: { cities: string[]; countries: string[] };
  /** Gerade in einer Private Show (Sneak Peek möglich) */
  inPrivateShow?: boolean;
  /** Abo-Aktion der Anbieterin */
  promo?: SubPromo;
  /** Demo-Datensatz – in Produktion kommen Profile ausschließlich aus verifizierten Accounts. */
  isDemo: true;
}

export type MessageKind = "text" | "image" | "voice" | "tip" | "ppv" | "system";

export interface ChatMessage {
  id: string;
  from: "me" | "them" | "system";
  kind: MessageKind;
  text?: string;
  mediaUrl?: string;
  tokens?: number; // Kosten / Trinkgeld / PPV-Preis
  unlocked?: boolean;
  /** Von der Anbieterin vorab hinterlegte Begrüßung – wird im Chat als solche gekennzeichnet. */
  auto?: boolean;
  at: string;
}

export interface Conversation {
  id: string;
  profileId: string;
  messages: ChatMessage[];
  matchedAt?: string;
}

export type TxKind =
  | "topup"
  | "chat_message"
  | "chat_minute"
  | "tip"
  | "ppv_unlock"
  | "super_like"
  | "private_show"
  | "subscription"
  | "shop_order"
  | "boost"
  | "ticket"
  | "gift"
  | "game"
  | "plus";

export interface Transaction {
  id: string;
  kind: TxKind;
  tokens: number; // positiv = Gutschrift, negativ = Ausgabe
  label: string;
  profileId?: string;
  at: string;
}

export type Role = "kunde" | "anbieter";

export type VerificationState = "none" | "draft" | "pending" | "approved" | "rejected";

export interface VerificationSubmission {
  id: string;
  userId: string;
  username: string;
  submittedAt: string;
  offers: OfferType[];
  idFront?: string;
  idBack?: string;
  selfieVideo?: string;
  prostSchG?: string;
  prostSchGNumber?: string;
  prostSchGValidUntil?: string;
  emergencyContact: { name: string; phone: string };
  consents: string[];
  state: VerificationState;
  note?: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  roles: Role[];
  gender: Gender;
  birthdate: string;
  city: string;
  premium: boolean;
  incognito: boolean;
  /** Kurzvorstellung für Anbieter:innen (Kundenprofil) */
  clientIntro?: { text: string; ageRange: string; languages: string[] };
  verification: VerificationState;
  /** Privatsphäre */
  privacy?: { hideOnline: boolean; hideFromSearchEngines: boolean; hideLastSeen: boolean };
}

/** Demo-Konto auf diesem Gerät. In Produktion: Supabase Auth (auth.users) + accounts-Tabelle. */
export interface DemoAccount {
  id: string;
  email: string; // klein geschrieben
  username: string;
  pw: { salt: string; hash: string; iterations: number };
  mfa?: { secret: string; recovery: string[] /* SHA-256-Hashes */; enabledAt: string };
  createdAt: string;
  passwordChangedAt: string;
  user: User;
}

export interface AuthSession {
  id: string;
  accountId: string;
  startedAt: string;
  lastActive: string;
  remember: boolean;
  mfa: boolean;
  device: string;
}

export type SecurityEventKind =
  | "login" | "login_failed" | "locked" | "logout" | "timeout" | "logout_all"
  | "password_changed" | "mfa_enabled" | "mfa_disabled" | "recovery_used" | "data_export" | "registered" | "kyc_viewed" | "warning_objection";

export interface SecurityEvent {
  id: string;
  kind: SecurityEventKind;
  at: string;
  device: string;
}
