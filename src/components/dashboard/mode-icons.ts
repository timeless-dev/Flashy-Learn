import { ArrowLeftRight, BookOpen, FileCheck2, Grid3x3, Headphones, Layers, ListChecks, Puzzle, TextCursorInput } from "lucide-react";
import type { ModeId } from "@/lib/modes";

export const MODE_ICONS_CLIENT: Record<ModeId, typeof Layers> = {
  flashcards: Layers,
  meaning: ListChecks,
  reverse: ArrowLeftRight,
  listening: Headphones,
  cloze: TextCursorInput,
  match: Puzzle,
  memory: Grid3x3,
  exam: FileCheck2,
  alphabet: BookOpen,
};
