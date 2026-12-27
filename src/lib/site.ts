// What the site is called and where it lives, for titles, canonical links, the sitemap and shared previews.
// NEXT_PUBLIC_SITE_URL is your own domain. On Vercel the project's production address is used until that is set.

export const SITE_NAME = "Wordopus";
/** The motto: lessons, flashcards and games. */
export const TAGLINE = "Learn, remember, play";
/** Says plainly what the tagline doesn't. */
export const OFFER = "Free language lessons, flashcards and games";
export const SITE_DESCRIPTION =
  "Learn a language with short lessons, remember it with flashcards that come back just before you'd forget, and play with the words you know. Free, and no account needed.";

const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "http://localhost:3000";

export const SITE_URL = (/^https?:\/\//.test(configured) ? configured : `https://${configured}`).replace(/\/+$/, "");

export const absolute = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;
