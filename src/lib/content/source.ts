import type {
  Card,
  Exam,
  Language,
  Level,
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
  cards(lang: string, scope: Scope, limit: number, offset: number): Promise<Card[]>;
  cardsByIds(lang: string, ids: string[]): Promise<Card[]>;
  newCards(lang: string, scope: Scope, excludeIds: string[], limit: number): Promise<Card[]>;
  randomCards(lang: string, scope: Scope, limit: number): Promise<Card[]>;
  randomQuestions(
    lang: string,
    filter: { level?: string | null; kind?: QuestionKind | null },
    limit: number,
  ): Promise<Question[]>;
  questionStats(lang: string): Promise<QuestionStats[]>;
  characters(lang: string): Promise<ScriptCharacter[]>;
}
