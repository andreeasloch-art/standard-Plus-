"use client";

import { useStore } from "./store";

/**
 * Oberflächen-Texte der Startseite (Kopfzeile, Filter, Karten). Profiltexte bleiben in der
 * Sprache der Anbieter:in. Weitere Sprachen: Schlüssel ergänzen, z. B. "ro", "pl".
 */
const DICT = {
  de: {
    location: "Land & Stadt",
    allLocations: "Alle Städte",
    europe: "Europa",
    world: "Weltweit",
    allIn: "Ganz {country}",
    soon: "bald",
    login: "Login",
    register: "Registrieren",
    language: "Sprache",
    filter: "Filter",
    reset: "Zurücksetzen",
    showResults: "{n} Profile anzeigen",
    profiles: "{n} Profile",
    loadMore: "Mehr laden",
    shownOf: "{shown} von {total}",
    noResults: "Keine Profile für diese Auswahl.",
    q_verified: "Verifiziert",
    q_new: "Neu",
    q_video: "Mit Video",
    q_reviews: "Mit Bewertungen",
    q_independent: "Unabhängig",
    q_tour: "Auf Tour",
    q_today: "Heute frei",
    q_recent: "Zuletzt angesehen",
    tag_duo: "Duo",
    agencies: "Agenturen & Clubs",
    profilesTab: "Profile",
    g_age: "Alter",
    g_price: "Preis (ab, pro Stunde/Termin)",
    g_height: "Größe",
    g_hair: "Haarfarbe",
    g_figure: "Figur",
    g_service: "Service",
    g_language: "Sprachen",
    g_origin: "Herkunft",
    g_travel: "Reisebereitschaft",
    s_erotik: "Erotik-Treffen",
    s_begleitung: "Begleitung",
    s_travel: "Travel-Escort",
    s_sugar: "Sugar",
    s_live: "Jetzt live",
    s_shop: "Mit Shop",
    t_lokal: "Nur lokal",
    t_europa: "Europaweit",
    t_weltweit: "Weltweit",
    tag_verified: "Verifiziert",
    tag_new: "Neu",
    tag_video: "Video",
    tag_tour: "Auf Tour",
    sponsored: "Gesponsert",
    years: "J.",
    nav_start: "Start",
    nav_search: "Suche",
    nav_discover: "Entdecken",
    nav_chats: "Chats",
    nav_me: "Ich",
  },
  en: {
    location: "Country & city",
    allLocations: "All cities",
    europe: "Europe",
    world: "Worldwide",
    allIn: "All of {country}",
    soon: "soon",
    login: "Login",
    register: "Sign up",
    language: "Language",
    filter: "Filters",
    reset: "Reset",
    showResults: "Show {n} profiles",
    profiles: "{n} profiles",
    loadMore: "Load more",
    shownOf: "{shown} of {total}",
    noResults: "No profiles match your selection.",
    q_verified: "Verified",
    q_new: "New",
    q_video: "With video",
    q_reviews: "With reviews",
    q_independent: "Independent",
    q_tour: "On tour",
    q_today: "Free today",
    q_recent: "Recently viewed",
    tag_duo: "Duo",
    agencies: "Agencies & clubs",
    profilesTab: "Profiles",
    g_age: "Age",
    g_price: "Price (from, per hour/date)",
    g_height: "Height",
    g_hair: "Hair colour",
    g_figure: "Body type",
    g_service: "Service",
    g_language: "Languages",
    g_origin: "Origin",
    g_travel: "Travel",
    s_erotik: "Erotic date",
    s_begleitung: "Companionship",
    s_travel: "Travel escort",
    s_sugar: "Sugar",
    s_live: "Live now",
    s_shop: "With shop",
    t_lokal: "Local only",
    t_europa: "Europe-wide",
    t_weltweit: "Worldwide",
    tag_verified: "Verified",
    tag_new: "New",
    tag_video: "Video",
    tag_tour: "On tour",
    sponsored: "Sponsored",
    years: "y",
    nav_start: "Home",
    nav_search: "Search",
    nav_discover: "Discover",
    nav_chats: "Chats",
    nav_me: "Me",
  },
} as const;

export type I18nKey = keyof (typeof DICT)["de"];
export const LANGS = [
  { code: "de" as const, label: "Deutsch", flag: "🇩🇪" },
  { code: "en" as const, label: "English", flag: "🇬🇧" },
];

/** Werte (Haarfarbe, Figur, Herkunft, Sprachen) für Englisch */
const VALUE_EN: Record<string, string> = {
  brünett: "Brunette", blond: "Blonde", rotblond: "Strawberry blonde", schwarz: "Black", dunkelblond: "Dark blonde", türkis: "Turquoise", braun: "Brown", "grau meliert": "Salt & pepper",
  schlank: "Slim", sportlich: "Sporty", kurvig: "Curvy", athletisch: "Athletic", zierlich: "Petite", normal: "Average",
  Deutschland: "Germany", Italien: "Italy", Rumänien: "Romania", Spanien: "Spain", Ukraine: "Ukraine", Frankreich: "France", Österreich: "Austria", Polen: "Poland",
  Deutsch: "German", Englisch: "English", Französisch: "French", Spanisch: "Spanish", Italienisch: "Italian", Russisch: "Russian", Polnisch: "Polish",
};

export function useT() {
  const lang = useStore((s) => s.lang);
  const t = (k: I18nKey, vars?: Record<string, string | number>) => {
    let str: string = DICT[lang][k] ?? DICT.de[k];
    if (vars) for (const [a, b] of Object.entries(vars)) str = str.replace(`{${a}}`, String(b));
    return str;
  };
  const v = (value: string) => (lang === "en" ? VALUE_EN[value] ?? value : value.charAt(0).toUpperCase() + value.slice(1));
  return { t, v, lang };
}
