// Garage — formatting helpers (display only).
// Currency formatting is centralized here: every amount in the app must pass
// through formatCurrency / formatCurrencyCents with the active tenant's currency
// so a SEK shop shows kronor and a EUR shop shows euros, etc.

// Pick a sensible locale per currency so the symbol/format reads naturally
// (e.g. SEK → "1 234,00 kr" in sv-SE).
const LOCALE_BY_CURRENCY: Record<string, string> = {
  SEK: "sv-SE",
  NOK: "nb-NO",
  DKK: "da-DK",
  EUR: "sv-SE",
  USD: "en-US",
  GBP: "en-GB",
};

function localeFor(currency: string): string {
  return LOCALE_BY_CURRENCY[currency] ?? "sv-SE";
}

export function formatCurrency(amount: number, currency = "SEK"): string {
  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyCents(amount: number, currency = "SEK"): string {
  return new Intl.NumberFormat(localeFor(currency), {
    style: "currency",
    currency,
  }).format(amount);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    day: "2-digit",
    month: "short",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function isToday(iso: string): boolean {
  const d = new Date(iso);
  const n = new Date();
  return (
    d.getFullYear() === n.getFullYear() &&
    d.getMonth() === n.getMonth() &&
    d.getDate() === n.getDate()
  );
}

/**
 * Phone digits in the international format wa.me needs. Swedish numbers written
 * the usual way ("070-123 45 67") get the 46 country code.
 */
export function whatsappDigits(phone?: string): string {
  const raw = (phone ?? "").trim();
  const digits = raw.replace(/\(0\)/g, "").replace(/\D/g, "");
  if (raw.startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) return `46${digits.slice(1)}`;
  return digits;
}
