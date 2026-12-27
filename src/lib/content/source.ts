import type {
  Card,
  Exam,
  Language,
  Level,
  ListCard,
  Question,
  QuestionKind,
  QuestionStats,
  Scope,
  ScriptCharacter,
  Topic,
} from "../types";

/** Everything the app needs to read content. Implemented by demo + Supabase sources. */
export interface ContentSource {
  languages(): Promise<Language[]>;
  exams(lang: string): Promise<Exam[]>;
  levels(lang: string): Promise<Level[]>;
  topics(lang: string): Promise<Topic[]>;
  cardCount(lang: string): Promise<number>;
  /** Words an admin has hidden. */
  hiddenCardIds(lang: string): Promise<string[]>;
  /** One page of a topic's or level's words, most useful first, without the details. */
  listCards(lang: string, scope: Scope, limit: number, offset: number): Promise<ListCard[]>;
  cardsByIds(lang: string, ids: string[]): Promise<Card[]>;
  /** The words with these keys that exist and aren't hidden, in the order asked for. */
  cardsByKeys(lang: string, keys: string[]): Promise<Card[]>;
  newCards(lang: string, scope: Scope, excludeIds: string[], limit: number): Promise<Card[]>;
  randomCards(lang: string, scope: Scope, limit: number): Promise<Card[]>;
  randomQuestions(
    lang: string,
    filter: { level?: string | null; kind?: QuestionKind | null },
    limit: number,
  ): Promise<Question[]>;
  questionStats(lang: string): Promise<QuestionStats[]>;
  /** Keys of questions that belong to full mock papers (e.g. "topik1-a-07"). */
  paperKeys(lang: string): Promise<string[]>;
  /** One mock paper's questions in official item order. */
  paperQuestions(lang: string, paper: string): Promise<Question[]>;
  characters(lang: string): Promise<ScriptCharacter[]>;
}
