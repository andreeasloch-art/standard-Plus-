/**
 * Escort-Buchung mit Anzahlung (Treuhand-Prinzip)
 *
 *  requested ──(Anbieterin bestätigt)──▶ accepted ──(Termin vorbei, bestätigt)──▶ completed
 *      │                                    │
 *      ├─(lehnt ab)──▶ declined            ├─(Kund:in storniert)──▶ cancelled_client
 *      ├─(keine Antwort in 24 h)▶ expired   └─(Anbieterin storniert)▶ cancelled_provider
 *      └─(Kund:in zieht zurück)─▶ withdrawn
 *
 * Anzahlung: Bei Anfrage wird sie beim Zahlungsanbieter nur reserviert (Autorisierung).
 * Bei Bestätigung wird sie eingezogen und liegt treuhänderisch bei der Plattform.
 * Nach dem Termin wird sie abzüglich Provision an die Anbieterin ausgezahlt.
 * Den Restbetrag zahlt die Kund:in direkt beim Treffen.
 */
import { COMMISSION } from "./config";
import type { OfferType, PriceUnit, Profile } from "./types";

export type BookingStatus =
  | "requested"
  | "accepted"
  | "declined"
  | "expired"
  | "withdrawn"
  | "cancelled_client"
  | "cancelled_provider"
  | "completed";

export type DepositState = "authorized" | "captured" | "released" | "refunded" | "paid_out" | "forfeited";

export type LocationType = "incall" | "hotel" | "privat" | "restaurant" | "reiseziel";

export interface Booking {
  id: string;
  profileId: string;
  clientId: string;
  clientName: string;
  offer: OfferType;
  unit: PriceUnit;
  quantity: number;
  start: string; // ISO
  end: string; // ISO
  locationType: LocationType;
  locationText: string; // Stadt/Hotel/Destination – genaue Adresse erst nach Bestätigung
  message: string;
  priceEur: number;
  depositEur: number;
  depositState: DepositState;
  status: BookingStatus;
  createdAt: string;
  respondBy: string;
  decidedAt?: string;
  declineReason?: string;
  cancelReason?: string;
  refundEur?: number;
  providerCheckIn?: string; // Sicherheits-Check-in der Anbieterin
  providerCheckOut?: string;
  reviewed?: boolean;
}

export const LOCATION_LABELS: Record<LocationType, string> = {
  incall: "Bei ihr / ihm (Incall)",
  hotel: "Hotel",
  privat: "Privatadresse (Outcall)",
  restaurant: "Restaurant / Event",
  reiseziel: "Reiseziel",
};

export const STATUS_LABELS: Record<BookingStatus, string> = {
  requested: "Angefragt",
  accepted: "Bestätigt",
  declined: "Abgelehnt",
  expired: "Abgelaufen",
  withdrawn: "Zurückgezogen",
  cancelled_client: "Von dir storniert",
  cancelled_provider: "Von Anbieter:in storniert",
  completed: "Abgeschlossen",
};

export const DEPOSIT_LABELS: Record<DepositState, string> = {
  authorized: "reserviert",
  captured: "treuhänderisch hinterlegt",
  released: "Reservierung aufgehoben",
  refunded: "erstattet",
  paid_out: "an Anbieter:in ausgezahlt",
  forfeited: "einbehalten (Storno-Gebühr)",
};

/** Antwortfrist für Anbieter:innen */
export const RESPONSE_HOURS = 24;
/** Kostenlose Stornierung durch Kund:innen bis X Stunden vor Beginn */
export const FREE_CANCEL_HOURS = 48;
/** Frühester Buchungsbeginn ab jetzt */
export const MIN_LEAD_HOURS = 2;

/** Stunden pro Preiseinheit – für Endzeit und Kalenderprüfung */
export const UNIT_HOURS: Record<PriceUnit, number> = {
  stunde: 1,
  abend: 5,
  nacht: 12,
  wochenende: 48,
  reise: 24,
  monat: 24 * 30,
};

export const UNIT_MAX_QTY: Record<PriceUnit, number> = {
  stunde: 8,
  abend: 1,
  nacht: 3,
  wochenende: 2,
  reise: 14,
  monat: 6,
};

/** Anzahlungsquote: je länger die Buchung, desto höher (Schutz vor No-Shows bei Reisen). */
export function depositRate(unit: PriceUnit) {
  if (unit === "reise" || unit === "wochenende") return 0.5;
  if (unit === "monat") return 0.25;
  return 0.3;
}

export function quote(price: number, unit: PriceUnit, quantity: number) {
  const total = Math.round(price * quantity * 100) / 100;
  const deposit = Math.round(total * depositRate(unit) * 100) / 100;
  const commission = Math.round(total * COMMISSION.booking * 100) / 100;
  return { total, deposit, rest: Math.round((total - deposit) * 100) / 100, commission, providerNet: total - commission };
}

export function endOf(startIso: string, unit: PriceUnit, quantity: number) {
  return new Date(new Date(startIso).getTime() + UNIT_HOURS[unit] * quantity * 3.6e6).toISOString();
}

/** Erstattung bei Storno durch Kund:in */
export function clientCancelRefund(b: Pick<Booking, "status" | "start" | "depositEur">, now = Date.now()) {
  if (b.status === "requested") return { refund: b.depositEur, free: true };
  const hoursLeft = (new Date(b.start).getTime() - now) / 3.6e6;
  if (hoursLeft >= FREE_CANCEL_HOURS) return { refund: b.depositEur, free: true };
  return { refund: 0, free: false };
}

export function isActive(b: Booking) {
  return b.status === "requested" || b.status === "accepted";
}

export function overlaps(a: { start: string; end: string }, b: { start: string; end: string }) {
  return new Date(a.start) < new Date(b.end) && new Date(b.start) < new Date(a.end);
}

/**
 * Verfügbarkeitskalender (Demo: deterministisch aus der Profil-ID).
 * Produktion: Tabelle `availability` + bestätigte Buchungen.
 */
export type DayState = "frei" | "belegt" | "reise";
export function dayState(profile: Pick<Profile, "id" | "status">, dayOffset: number): DayState {
  const seed = (parseInt(profile.id.slice(1)) * 7 + dayOffset * 3) % 5;
  if (dayOffset === 0 && profile.status === "available_today") return "frei";
  if (profile.status === "traveling" && dayOffset < 3) return "reise";
  return seed < 2 ? "belegt" : "frei";
}

export function dayOffsetOf(date: Date) {
  const a = new Date();
  a.setHours(0, 0, 0, 0);
  const b = new Date(date);
  b.setHours(0, 0, 0, 0);
  return Math.round((b.getTime() - a.getTime()) / 864e5);
}

/** Auszahlbare Netto-Einnahmen aus Anzahlungen (abgeschlossen oder einbehalten), nach Provision */
export const bookingEarningsNet = (bookings: Booking[]) =>
  bookings.filter((b) => b.depositState === "paid_out" || b.depositState === "forfeited").reduce((a, b) => a + b.depositEur * (1 - COMMISSION.booking), 0);
