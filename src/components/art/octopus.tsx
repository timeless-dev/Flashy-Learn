import type { ArtProps } from "./kit";
import { OCTOPUS, OCTOPUS_WITH_CARDS } from "./octopus-shapes";

const draw = (viewBox: string, shapes: string) =>
  function Drawing({ className }: ArtProps) {
    return <svg viewBox={viewBox} className={className} aria-hidden focusable="false" dangerouslySetInnerHTML={{ __html: shapes }} />;
  };

/** The octopus of the logo. */
export const Octopus = draw("0 0 100 100", OCTOPUS);

/** The same octopus holding two flashcards. */
export const OctopusWithCards = draw("-4 0 108 100", OCTOPUS_WITH_CARDS);
