// What /api/visit works out from a request before anything is counted.
// The figures made from it are defined in supabase/migrations/*_admin.sql.

/** EU, EEA, UK and Switzerland, with the overseas areas that have their own code. */
const ASK_FIRST = new Set(
  ("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH " + "AX GF GP MF MQ RE YT").split(" "),
);
/** Codes hosts use when they can't tell the country (Tor included). */
const UNKNOWN = new Set(["XX", "ZZ", "T1"]);

/** Whether a visitor has to agree before being counted. An unknown country counts as yes. */
export function needsConsent(country: string | null): boolean {
  const c = country?.toUpperCase() ?? "";
  return !/^[A-Z][A-Z0-9]$/.test(c) || UNKNOWN.has(c) || ASK_FIRST.has(c);
}

// "Cubot" is a phone brand.
const BOT =
  /(?<!cu)bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|preview|monitor|facebookexternalhit|whatsapp\/|curl\/|wget|python|java\/|okhttp|axios|node-fetch|go-http|phantomjs|puppeteer|playwright|selenium/i;

export const isBot = (ua: string): boolean => !ua.trim() || BOT.test(ua);

/** Newer iPads introduce themselves as Macs, so they count as computers. */
export function deviceOf(ua: string): "phone" | "tablet" | "computer" {
  if (/ipad|tablet|kindle|silk\/|playbook/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return "tablet";
  return /mobi|iphone|ipod|android/i.test(ua) ? "phone" : "computer";
}

const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");

/** The name of the site a visitor came from, never the full address. */
export function sourceOf(referrer: string, ownHost: string): string {
  try {
    const host = bare(new URL(referrer).host);
    return host && host !== bare(ownHost) ? host : "direct";
  } catch {
    return "direct";
  }
}

/** "/ko/study" → "ko". The database keeps it only if that language exists. */
export const languageOf = (path: string): string | null => /^\/([a-z]{2})(?:\/|$)/.exec(path)?.[1] ?? null;
