import { korean } from "./korean";
import type { LanguageLanding } from "./types";

/** Hand-made landing content by language code. Add a file next to korean.tsx and list it here. */
const LANDINGS: Record<string, LanguageLanding> = { ko: korean };

export const landingFor = (code: string): LanguageLanding => LANDINGS[code] ?? {};
