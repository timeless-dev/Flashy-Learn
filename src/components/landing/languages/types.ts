import type { GoodbyeLetter } from "../goodbye";
import type { HeroCard } from "../hero";
import type { DeckCard } from "../swipe-deck";

/**
 * Everything on /learn/<language> that can't come from the database. All of it
 * is optional: a language with no file here still gets a page built from its
 * name, tagline, levels and topics.
 */
export interface LanguageLanding {
  /** Poster paints, top to bottom. Korean's are the default. */
  paint?: { hero: string; play: string; hill: string; round: string; topics: string };
  hero?: {
    title: React.ReactNode;
    sticker?: React.ReactNode;
    blurb: (cards: number) => React.ReactNode;
    cards: HeroCard[];
  };
  /** A playable section about the writing system or the sounds. */
  play?: { title: string; text: string; stickers: React.ReactNode; toy: React.ReactNode };
  ladder?: { title: string; text: string; script?: { label: string; body: string }; mascot: React.ReactNode };
  round?: DeckCard[];
  goodbye?: { title: string; letters: GoodbyeLetter[]; letterClassName?: string; say: string; meaning: string; line: string };
}
