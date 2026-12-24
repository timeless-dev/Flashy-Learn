import type { GoodbyeLetter } from "../goodbye";
import type { HeroCard } from "../hero";
import type { DeckCard } from "../swipe-deck";

/**
 * Everything on /learn/<language> that can't come from the database. All of it
 * is optional: a language with no file here still gets a page built from its
 * name, tagline, levels and topics.
 */
export interface LanguageLanding {
  hero?: {
    title: React.ReactNode;
    sticker?: React.ReactNode;
    blurb: (cards: number) => string;
    cards: HeroCard[];
  };
  /** A playable section about the writing system or the sounds. */
  play?: { title: string; text: string; stickers: React.ReactNode; toy: React.ReactNode };
  ladder?: { title: string; text: string; script?: { label: string; body: string }; mascot: React.ReactNode };
  round?: DeckCard[];
  goodbye?: { title: string; letters: GoodbyeLetter[]; say: string; meaning: string; line: string };
}
