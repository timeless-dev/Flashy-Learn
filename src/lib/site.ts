// Where the site lives, for canonical links, the sitemap and shared previews.
// NEXT_PUBLIC_SITE_URL is your own domain. On Vercel the project's production address is used until that is set.

const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "http://localhost:3000";

export const SITE_URL = (/^https?:\/\//.test(configured) ? configured : `https://${configured}`).replace(/\/+$/, "");

export const absolute = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;
