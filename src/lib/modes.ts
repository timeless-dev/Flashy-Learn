import type { ColorKey } from "./types";

export type ModeId = "flashcards" | "meaning" | "reverse" | "listening" | "cloze" | "match" | "memory" | "exam" | "alphabet";

export interface ModeInfo {
  id: ModeId;
  title: string;
  blurb: string;
  science: string;
  color: ColorKey;
  path: string; // relative to /[lang]
  query?: Record<string, string>;
}

// Ways to practise. Each mode maps to a well-studied learning technique, shown in the UI so
// learners understand *why* a mode helps (that understanding boosts motivation).
export const MODES: ModeInfo[] = [
  {
    id: "flashcards",
    title: "Flashcards",
    blurb: "Spaced repetition shows each word right before you'd forget it.",
    science: "Spaced repetition",
    color: "violet",
    path: "study",
  },
  {
    id: "meaning",
    title: "Multiple choice",
    blurb: "See the word, pick its meaning. Instant feedback locks it in.",
    science: "Retrieval practice",
    color: "emerald",
    path: "quiz",
    query: { type: "meaning" },
  },
  {
    id: "reverse",
    title: "Recall the word",
    blurb: "See the English, choose the right word. Harder, so it sticks longer.",
    science: "Desirable difficulty",
    color: "sky",
    path: "quiz",
    query: { type: "reverse" },
  },
  {
    id: "listening",
    title: "Listening",
    blurb: "Hear it, then choose the meaning. Trains your ear, not just your eyes.",
    science: "Dual coding",
    color: "pink",
    path: "quiz",
    query: { type: "listening" },
  },
  {
    id: "cloze",
    title: "Fill the blank",
    blurb: "Complete real sentences so words come with their context.",
    science: "Context learning",
    color: "amber",
    path: "quiz",
    query: { type: "cloze" },
  },
  {
    id: "match",
    title: "Match pairs",
    blurb: "Race the clock matching words to meanings. Builds fluency.",
    science: "Interleaving",
    color: "orange",
    path: "match",
  },
  {
    id: "exam",
    title: "Exam practice",
    blurb: "Exam-style vocabulary, grammar, reading and listening questions.",
    science: "Test-enhanced learning",
    color: "indigo",
    path: "exam",
  },
];

/** Games are for playing, and live on /[lang]/games. A new one also needs an icon and a page at its path. */
export const GAMES: ModeInfo[] = [
  {
    id: "memory",
    title: "Memory",
    blurb: "Flip two cards and find each word with its English. The fewest tries wins.",
    science: "Paired associates",
    color: "teal",
    path: "games/memory",
  },
];

export function modeHref(lang: string, mode: ModeInfo, scope: { topic?: string | null; level?: string | null } = {}) {
  const params = new URLSearchParams(mode.query ?? {});
  if (scope.topic) params.set("topic", scope.topic);
  if (scope.level) params.set("level", scope.level);
  const q = params.toString();
  return `/${lang}/${mode.path}${q ? `?${q}` : ""}`;
}

export const GREETINGS: Record<string, string> = {
  ko: "안녕하세요",
  ja: "こんにちは",
  zh: "你好",
  es: "¡Hola",
  de: "Hallo",
};

// Short, evidence-based study tips shown on the dashboard.
export const TIPS: { title: string; body: string; script?: boolean }[] = [
  { title: "Little and often wins", body: "Ten minutes a day beats an hour once a week. Spacing practice out is one of the most reliable findings in memory research." },
  { title: "Guess before you flip", body: "Say the answer out loud before revealing it. The effort of retrieving — even if you're wrong — is what builds memory." },
  { title: "Be honest with ratings", body: "Pressing “Again” isn't failing. It tells the scheduler to show the card sooner, so you actually learn it." },
  { title: "Hear it, say it", body: "Play the audio and shadow it. Linking sound, spelling and meaning (dual coding) makes words easier to recall." },
  { title: "Mix it up", body: "Switching between topics and modes (interleaving) feels harder but leads to better long-term retention than blocks of one thing." },
  { title: "Use the mnemonic", body: "A vivid, silly image tied to the sound of a word can cut learning time dramatically. Make your own if ours doesn't click." },
  { title: "Sleep on it", body: "Memories consolidate during sleep. A short review before bed and another in the morning is a powerful combo." },
  { title: "Read the script, not romanization", body: "Romanization is a crutch. Hide it in Settings once you know the letters, and your reading speed will jump.", script: true },
];
