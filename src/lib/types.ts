// Shared content types. These mirror the Supabase views (see supabase/migrations)
// and the JSON files in /content, so the app works the same in both modes.

export type ColorKey =
  | "rose"
  | "orange"
  | "amber"
  | "lime"
  | "emerald"
  | "teal"
  | "sky"
  | "indigo"
  | "violet"
  | "fuchsia"
  | "pink"
  | "cyan"
  | "slate";

export interface Language {
  code: string;
  name: string;
  native_name: string;
  flag: string | null;
  tts_locale: string;
  script_name: string | null;
  has_romanization: boolean;
  is_active: boolean;
  sort_order: number;
  accent: ColorKey | null;
  tagline: string | null;
}

export interface Exam {
  id: string;
  language_code: string;
  slug: string;
  name: string;
  full_name: string | null;
  description: string | null;
}

export interface Level {
  id: string;
  language_code: string;
  exam_slug: string | null;
  slug: string;
  tier: string | null;
  name: string;
  cefr: string | null;
  description: string | null;
  target_words: number | null;
  sort_order: number;
  card_count: number;
}

export interface Topic {
  id: string;
  language_code: string;
  slug: string;
  name: string;
  native_name: string | null;
  description: string | null;
  icon: string | null;
  color: ColorKey | null;
  sort_order: number;
  card_count: number;
}

export type CardType = "word" | "phrase" | "grammar";

export interface Card {
  id: string;
  language_code: string;
  key: string;
  type: CardType;
  term: string;
  /** Latin spelling. Languages already written in Latin letters keep a noun's or verb's forms here ("die Hunde"). */
  romanization: string | null;
  /** How it sounds when the spelling doesn't show it. Japanese: the kana, with spaces between words. */
  pronunciation: string | null;
  ipa: string | null;
  meaning: string;
  part_of_speech: string | null;
  example: string | null;
  /** Where the word stands in the example, when the content marks it. */
  example_marks: [number, number][] | null;
  example_romanization: string | null;
  example_translation: string | null;
  mnemonic: string | null;
  notes: string | null;
  image_url: string | null;
  audio_url: string | null;
  level_slug: string | null;
  topic_slugs: string[];
  frequency: number | null;
}

/** What a word list shows before a row is opened. Pages send this for every word, so keep it small. */
export type ListCard = Pick<
  Card,
  "id" | "type" | "term" | "romanization" | "meaning" | "audio_url" | "level_slug" | "topic_slugs"
>;

/** The rest of a word, loaded when its row is opened. */
export type CardDetail = Pick<
  Card,
  | "id"
  | "pronunciation"
  | "ipa"
  | "part_of_speech"
  | "example"
  | "example_marks"
  | "example_romanization"
  | "example_translation"
  | "mnemonic"
  | "notes"
>;

export type QuestionKind = "vocabulary" | "grammar" | "reading" | "listening";

export interface QuestionOption {
  text: string;
  translation: string | null;
}

export interface Question {
  id: string;
  key: string;
  language_code: string;
  level_slug: string | null;
  topic_slug: string | null;
  kind: QuestionKind;
  instruction: string | null;
  instruction_translation: string | null;
  passage: string | null;
  passage_translation: string | null;
  prompt: string | null;
  prompt_translation: string | null;
  audio_text: string | null;
  audio_translation: string | null;
  audio_url: string | null;
  options: QuestionOption[];
  answer: number;
  explanation: string | null;
}

export type CharacterKind =
  | "consonant"
  | "double_consonant"
  | "vowel"
  | "compound_vowel"
  | string;

export interface ScriptCharacter {
  id: string;
  language_code: string;
  char: string;
  name: string | null;
  kind: CharacterKind;
  romanization: string | null;
  ipa: string | null;
  sound_hint: string | null;
  sample_syllable: string | null;
  example_term: string | null;
  example_romanization: string | null;
  example_meaning: string | null;
  mnemonic: string | null;
  audio_url: string | null;
  sort_order: number;
}

export interface Scope {
  topic?: string | null;
  level?: string | null;
}

/** A complete exam paper (a full mock test), assembled from questions keyed `<paper>-<NN>`. */
export interface MockPaper {
  id: string; // "topik1-a"
  exam: string; // "TOPIK I"
  label: string; // "Mock test A"
  badge: string; // "A", or the level ("N5") when each level has one paper
  total: number;
  sections: { label: string; count: number }[];
  minutes: number;
  /** Most points the paper can give. */
  max: number;
  /** True when the score decides which level you get; false when the paper is for one level, passed or failed. */
  graded: boolean;
  /** What the real exam has and this test doesn't. */
  note: string | null;
}

export interface QuestionStats {
  level_slug: string | null;
  kind: QuestionKind;
  count: number;
}
