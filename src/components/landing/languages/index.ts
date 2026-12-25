import { chinese } from "./chinese";
import { german } from "./german";
import { japanese } from "./japanese";
import { korean } from "./korean";
import { spanish } from "./spanish";
import type { LanguageLanding } from "./types";

/** Hand-made landing content by language code. Add a file next to korean.tsx and list it here. */
const LANDINGS: Record<string, LanguageLanding> = { ko: korean, ja: japanese, zh: chinese, es: spanish, de: german };

export const landingFor = (code: string): LanguageLanding => LANDINGS[code] ?? {};
