/**
 * Das eigene Anbieterprofil, wie Kund:innen es sehen – zusammengesetzt aus Konto und Einstellungen.
 * In Produktion liest die Profilseite dieselben Felder aus `provider_profiles`.
 */
import type { MyContent, MyProduct, ProviderSettings } from "./store";
import type { OfferType, Profile, ProfileKind, User } from "./types";

const OFFERS: OfferType[] = ["erotik", "begleitung", "travel", "sugar"];

function ageFrom(birthdate: string) {
  const b = new Date(birthdate);
  if (Number.isNaN(b.getTime())) return 18;
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}

export function buildMyProfile(user: User, provider: ProviderSettings, content: MyContent[], products: MyProduct[]): Profile {
  const offers = OFFERS.filter((o) => provider.services[o]);
  const kinds: ProfileKind[] = [];
  if (offers.some((o) => o !== "sugar")) kinds.push("escort");
  if (provider.services.shop || provider.services.abo || products.length > 0) kinds.push("creator");
  if (provider.services.videochat) kinds.push("videochat");
  const promo = provider.promos.find((p) => new Date(p.until).getTime() > Date.now());
  const hidden = user.privacy?.hideOnline;
  return {
    id: "me",
    slug: "vorschau",
    displayName: user.username,
    age: ageFrom(user.birthdate),
    gender: user.gender,
    city: user.city,
    region: "",
    lat: 0,
    lng: 0,
    languages: user.clientIntro?.languages ?? ["Deutsch"],
    headline: user.clientIntro?.text?.slice(0, 80) || "Deine Überschrift",
    about: user.clientIntro?.text ?? "",
    offers,
    kinds,
    prices: offers.map((o) => ({ offer: o, unit: o === "travel" ? "reise" : o === "sugar" ? "monat" : "stunde", eur: provider.hourly })),
    looks: { heightCm: 170, figure: "–", hair: "–", eyes: "–" },
    likes: [],
    noGos: [],
    // „Online“ nur, wenn die Anbieterin es nicht verborgen hat
    status: provider.live ? "live" : hidden ? "offline" : "online",
    availableNowUntil: provider.availableNowUntil,
    verified: user.verification === "approved",
    vip: false,
    chatPricing: provider.chatPricing,
    privateShowPerMinute: provider.privatePerMin,
    subscriptionEur: provider.subscriptionEur,
    hue: 300,
    galleryCount: content.length,
    lockedCount: content.filter((c) => c.visibility !== "public").length,
    reviews: [],
    joinedAt: new Date().toISOString(),
    hasVideo: content.some((c) => c.kind === "video"),
    independent: true,
    origin: "",
    travelRange: provider.services.travel ? "europa" : "lokal",
    hours: provider.hours,
    responseMinutes: 0,
    reliability: { bookings: 0, providerCancels: 0 },
    photosVerifiedAt: provider.photosVerifiedAt ?? new Date(0).toISOString(),
    traits: provider.traits ?? [],
    geoBlock: provider.geoBlock,
    promo,
    isDemo: true,
  };
}
