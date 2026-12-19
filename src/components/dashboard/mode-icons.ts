import { ArrowLeftRight, BookOpen, FileCheck2, Headphones, Layers, ListChecks, Puzzle, TextCursorInput } from "lucide-react";
import type { ModeId } from "@/lib/modes";

export const MODE_ICONS_CLIENT: Record<ModeId, typeof Layers> = {
  flashcards: Layers,
  meaning: ListChecks,
  reverse: ArrowLeftRight,
  listening: Headphones,
  cloze: TextCursorInput,
  match: Puzzle,
  exam: FileCheck2,
  alphabet: BookOpen,
};
