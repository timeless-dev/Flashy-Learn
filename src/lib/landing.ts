import type { Language } from "./types";

/** Each language's public page lives at /learn/<name>, e.g. /learn/korean. */
export const landingSlug = (l: Pick<Language, "name">) => l.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const landingHref = (l: Pick<Language, "name">) => `/learn/${landingSlug(l)}`;
