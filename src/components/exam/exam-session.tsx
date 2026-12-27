"use client";

import {
  ArrowRight,
  BookOpenText,
  Check,
  FileCheck2,
  Headphones,
  Languages,
  Play,
  RotateCcw,
  SkipForward,
  Snail,
  Timer,
  Type,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { levelColor } from "@/lib/colors";
import { parsePaperKey, questionNumber, scorePaper, sectionFor } from "@/lib/mock-papers";
import { useProgress } from "@/lib/progress/provider";
import { levelBadge } from "@/lib/study-text";
import { speak, spokenText, stopSpeaking } from "@/lib/tts";
import type { Exam, Level, MockPaper, Question, QuestionKind, QuestionStats } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { cn, dayKey, formatDuration } from "@/lib/utils";
import { Readable } from "../readable";
import { useLanguage } from "../language-context";
import { SessionSkeleton, SessionTopBar, StatTile } from "../session-ui";
import { buttonVariants } from "../ui/button";
import { Kbd, Ring } from "../ui/primitives";

const CIRCLED = [..."①②③④⑤⑥⑦⑧⑨⑩"];
/** The key for the last answer: the tenth is 0. */
const lastKey = (options: number) => (options === 10 ? 0 : options);

const KINDS: { id: QuestionKind | "all"; label: string; icon: typeof Type; hint: string }[] = [
  { id: "all", label: "Mixed", icon: FileCheck2, hint: "A bit of everything" },
  { id: "vocabulary", label: "Vocabulary", icon: Languages, hint: "Choose the right word" },
  { id: "grammar", label: "Grammar", icon: Type, hint: "Endings, particles, patterns" },
  { id: "reading", label: "Reading", icon: BookOpenText, hint: "Short passages" },
  { id: "listening", label: "Listening", icon: Headphones, hint: "Audio comprehension" },
];

interface Answer {
  q: Question;
  /** -1 = skipped (mock tests only) */
  chosen: number;
  correct: boolean;
}

/** Wall-clock milliseconds; only called from event handlers and effects. */
const nowMs = () => Date.now();

/** Countdown for a timed mock test. Lives in its own component so only it re-renders every second. */
function MockTimer({ deadline }: { deadline: number }) {
  const now = useNow(1000);
  const left = now ? Math.max(0, deadline - now.getTime()) : 0;
  const min = Math.floor(left / 60000);
  const sec = Math.floor((left % 60000) / 1000);
  return (
    <span
      className={cn(
        "inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-bold tabular-nums",
        now && left < 5 * 60000 ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-600",
      )}
      title="Time left"
    >
      <Timer className="size-4" />
      {now ? `${min}:${String(sec).padStart(2, "0")}` : "—:—"}
    </span>
  );
}

export function ExamSession({
  exams,
  levels,
  stats,
  papers,
}: {
  exams: Exam[];
  levels: Level[];
  stats: QuestionStats[];
  papers: MockPaper[];
}) {
  const language = useLanguage();
  const lang = language.code;
  const search = useSearchParams();
  const { store, settings, notifyChange } = useProgress();
  const examName = exams[0]?.name ?? "Exam";

  const [level, setLevel] = useState<string | null>(search.get("level"));
  const [kind, setKind] = useState<QuestionKind | "all">((search.get("kind") as QuestionKind) || "all");
  const [count, setCount] = useState(10);
  const [phase, setPhase] = useState<"setup" | "loading" | "running" | "done">("setup");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [showTranslation, setShowTranslation] = useState(false);
  const startedAt = useRef(0);
  const [elapsedAtEnd, setElapsedAtEnd] = useState(0);
  // Full mock test: questions in official order, timed, answers revealed only at the end.
  const [paper, setPaper] = useState<MockPaper | null>(null);
  const [deadline, setDeadline] = useState(0);
  const testMode = paper !== null;

  const available = useMemo(
    () =>
      stats
        .filter((s) => (!level || s.level_slug === level) && (kind === "all" || s.kind === kind))
        .reduce((n, s) => n + s.count, 0),
    [stats, level, kind],
  );
  const countFor = (k: QuestionKind | "all") =>
    stats.filter((s) => (!level || s.level_slug === level) && (k === "all" || s.kind === k)).reduce((n, s) => n + s.count, 0);
  const levelCount = (slug: string | null) => stats.filter((s) => !slug || s.level_slug === slug).reduce((n, s) => n + s.count, 0);

  useEffect(() => () => notifyChange(), [notifyChange]);

  const load = async (params: URLSearchParams, mock: MockPaper | null) => {
    setPhase("loading");
    try {
      const res = await fetch(`/api/${lang}/questions?${params}`);
      const data = (await res.json()) as { questions?: Question[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      if (!data.questions?.length) throw new Error("No questions match these filters yet.");
      setQuestions(data.questions);
      setIndex(0);
      setPicked(null);
      setAnswers([]);
      setShowTranslation(false);
      setPaper(mock);
      startedAt.current = nowMs();
      setDeadline(mock ? startedAt.current + mock.minutes * 60_000 : 0);
      setPhase("running");
    } catch (e) {
      toast.error((e as Error).message);
      setPhase("setup");
    }
  };

  const start = () => {
    const params = new URLSearchParams({ count: String(count) });
    if (level) params.set("level", level);
    if (kind !== "all") params.set("kind", kind);
    return load(params, null);
  };

  const startPaper = (p: MockPaper) => load(new URLSearchParams({ paper: p.id }), p);

  const q = questions[index];

  const playAudio = useCallback(
    (slow = false) => {
      if (!q) return;
      const text = q.audio_text ?? q.passage ?? "";
      if (!text && !q.audio_url) return;
      speak(spokenText(text), {
        locale: language.tts_locale,
        rate: slow ? Math.max(0.5, settings.speechRate - 0.3) : settings.speechRate,
        audioUrl: slow ? null : q.audio_url,
      });
    },
    [q, language.tts_locale, settings.speechRate],
  );

  useEffect(() => {
    if (phase === "running" && q?.kind === "listening" && picked === null) {
      const t = window.setTimeout(() => playAudio(), 300);
      return () => window.clearTimeout(t);
    }
  }, [phase, q?.id, q?.kind, picked, playAudio]);

  const finish = useCallback(
    (all: Answer[]) => {
      stopSpeaking();
      const duration = Date.now() - startedAt.current;
      setAnswers(all);
      setElapsedAtEnd(duration);
      setPhase("done");
      store
        .recordQuiz({
          language_code: lang,
          mode: paper ? `mock:${paper.id}` : `exam:${kind}`,
          topic_slug: null,
          level_slug: paper ? null : level,
          total: paper ? questions.length : all.length,
          correct: all.filter((a) => a.correct).length,
          duration_ms: duration,
        })
        .catch(() => {});
    },
    [store, lang, paper, kind, level, questions.length],
  );

  const choose = useCallback(
    (i: number) => {
      if (!q || picked !== null || i >= q.options.length) return;
      const skipped = i < 0;
      const correct = i === q.answer;
      const all = [...answers, { q, chosen: i, correct }];
      if (!skipped) {
        store
          .bumpActivity(lang, dayKey(new Date()), { quiz_answers: 1, quiz_correct: correct ? 1 : 0, xp: correct ? 3 : 0 })
          .catch((e) => toast.error(`Couldn't save: ${e.message}`));
      }
      if (testMode) {
        // Mock test: no feedback, straight to the next item.
        if (index + 1 >= questions.length) finish(all);
        else {
          setAnswers(all);
          setIndex(index + 1);
        }
        return;
      }
      setPicked(i);
      setAnswers(all);
    },
    [q, picked, answers, store, lang, testMode, index, questions.length, finish],
  );

  const next = useCallback(() => {
    if (picked === null) return;
    if (index + 1 >= questions.length) {
      finish(answers);
      return;
    }
    setPicked(null);
    setShowTranslation(false);
    setIndex((i) => i + 1);
  }, [picked, index, questions.length, answers, finish]);

  // Time's up: hand in the paper with whatever has been answered.
  const finishRef = useRef(finish);
  const answersRef = useRef(answers);
  useEffect(() => {
    finishRef.current = finish;
    answersRef.current = answers;
  });
  useEffect(() => {
    if (phase !== "running" || !testMode) return;
    const t = window.setTimeout(() => {
      toast.info("Time's up! Your answers have been handed in.");
      finishRef.current(answersRef.current);
    }, Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(t);
  }, [phase, testMode, deadline]);

  useEffect(() => {
    if (phase !== "running") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (picked === null && /^\d$/.test(e.key)) choose((Number(e.key) || 10) - 1);
      else if (picked !== null && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        next();
      } else if (!testMode && (e.key === "t" || e.key === "T")) setShowTranslation((s) => !s);
      else if (e.key === "r" || e.key === "R") playAudio();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, picked, choose, next, playAudio, testMode]);

  const tiers = useMemo(() => {
    const m = new Map<string, Level[]>();
    for (const l of levels) m.set(l.tier ?? "Levels", [...(m.get(l.tier ?? "Levels") ?? []), l]);
    return [...m.entries()];
  }, [levels]);

  // ── Setup ──────────────────────────────────────────────────────────────────
  if (phase === "setup" || phase === "loading") {
    return (
      <>
        <SessionTopBar exitHref={`/${lang}/levels`} title={`${examName} practice`} progress={0} total={1} />
        <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-6">
          <div className="text-center">
            <h1 className="font-display uppercase text-ink text-6xl leading-[0.88] sm:text-8xl">{examName} practice</h1>
            <p className="mx-auto mt-4 max-w-md text-slate-600">
              Exam-style questions with instant feedback and explanations. Testing yourself is one of the most effective ways to learn.
            </p>
          </div>

          {papers.length > 0 && (
            <>
              <h2 className="mb-2 mt-8 font-display uppercase text-ink text-2xl leading-none">Full mock test</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {papers.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={phase === "loading"}
                    onClick={() => startPaper(p)}
                    className={cn("flex items-center gap-4 rounded-[1.75rem] p-5 text-left text-ink transition hover:-rotate-1 hover:scale-[1.02] disabled:opacity-60", i % 2 ? "bg-candy" : "bg-tangerine")}
                  >
                    <span className="font-display grid size-16 shrink-0 -rotate-6 place-items-center rounded-2xl bg-cream text-5xl leading-none">{p.badge}</span>
                    <span className="min-w-0">
                      <span className="font-display block text-3xl uppercase leading-none">
                        {p.exam} {p.label}
                      </span>
                      <span className="mt-1.5 block text-sm font-semibold">
                        {p.total} questions in {p.minutes} minutes
                      </span>
                      <span className="block text-sm">
                        {p.sections.map((s) => `${s.count} ${s.label}`).join(", ")}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 text-sm text-slate-500">
                Same format and timing as the real test. Answers come at the end, with an estimated score
                {papers.every((p) => p.max === papers[0].max) ? ` out of ${papers[0].max}` : ""} and {papers.some((p) => p.graded) ? "your level" : "whether you'd pass"}.
                {[...new Set(papers.map((p) => p.note).filter(Boolean))].map((note) => (
                  <span key={note} className="mt-1 block">
                    {note}
                  </span>
                ))}
              </p>
              <h2 className="mb-2 mt-8 font-display uppercase text-ink text-2xl leading-none">Or practise by level</h2>
            </>
          )}
          {papers.length === 0 && <h2 className="mb-2 mt-8 font-display uppercase text-ink text-2xl leading-none">Level</h2>}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setLevel(null)}
              className={cn(
                "w-full rounded-3xl border-2 px-5 py-4 text-left text-sm font-bold transition",
                !level ? "border-ink bg-lemon" : "border-transparent bg-card hover:border-ink/40",
              )}
            >
              All levels <span className="ml-1 font-medium text-slate-600">{levelCount(null)} questions</span>
            </button>
            {tiers.map(([tier, ls]) => (
              <div key={tier}>
                <p className="mb-2 text-sm font-bold text-ink">{tier}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ls.map((l) => {
                    const c = levelColor(l.sort_order);
                    const n = levelCount(l.slug);
                    return (
                      <button
                        key={l.slug}
                        type="button"
                        disabled={n === 0}
                        onClick={() => setLevel(l.slug)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-3xl border-2 p-2 text-left transition disabled:opacity-40",
                          level === l.slug ? "border-ink bg-lemon" : "border-transparent bg-card hover:border-ink/40",
                        )}
                      >
                        <span className={cn("font-display grid size-12 shrink-0 place-items-center rounded-t-3xl rounded-b-xl pt-1 text-3xl leading-none", c.pop)}>
                          {levelBadge(l)}
                        </span>
                        <span>
                          <span className="block text-sm font-bold text-ink">{l.name}</span>
                          <span className="block whitespace-nowrap text-xs text-slate-600">{n} questions</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <h2 className="mb-2 mt-8 font-display uppercase text-ink text-2xl leading-none">Section</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {KINDS.map((k) => {
              const n = countFor(k.id);
              const Icon = k.icon;
              return (
                <button
                  key={k.id}
                  type="button"
                  disabled={n === 0}
                  onClick={() => setKind(k.id)}
                  className={cn(
                    "flex flex-col items-start rounded-3xl border-2 p-4 text-left transition disabled:opacity-40",
                    kind === k.id ? "border-ink bg-lemon" : "border-transparent bg-card hover:border-ink/40",
                  )}
                >
                  <Icon className="size-6 text-ink" />
                  <span className="mt-3 text-sm font-bold text-ink">{k.label}</span>
                  <span className="text-xs text-slate-600">{n} questions</span>
                </button>
              );
            })}
          </div>

          <h2 className="mb-2 mt-8 font-display uppercase text-ink text-2xl leading-none">Length</h2>
          <div className="flex gap-2">
            {[5, 10, 20].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCount(n)}
                className={cn(
                  "h-12 flex-1 rounded-full border-2 text-sm font-bold text-ink transition",
                  count === n ? "border-ink bg-lemon" : "border-transparent bg-card hover:border-ink/40",
                )}
              >
                {n} questions
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={available === 0 || phase === "loading"}
            onClick={start}
            className={buttonVariants({ size: "xl", className: "mt-8 w-full" })}
          >
            <Play className="size-4 fill-current" />
            {phase === "loading" ? "Loading…" : available === 0 ? "No questions for this selection" : `Start (${Math.min(count, available)} questions)`}
          </button>
        </div>
      </>
    );
  }

  // ── Results ────────────────────────────────────────────────────────────────
  if (phase === "done") {
    const correct = answers.filter((a) => a.correct).length;
    const pct = Math.round((correct / Math.max(1, answers.length)) * 100);
    const byKind = KINDS.slice(1)
      .map((k) => {
        const list = answers.filter((a) => a.q.kind === k.id);
        return { ...k, total: list.length, correct: list.filter((a) => a.correct).length };
      })
      .filter((k) => k.total > 0);
    const mock = paper ? scorePaper(paper.id, answers.map((a) => ({ key: a.q.key, correct: a.correct }))) : null;
    const nextMark = mock ? [...mock.passMarks].reverse().find((m) => mock.total < m.min) : null;
    return (
      <>
        <SessionTopBar
          exitHref={`/${lang}/levels`}
          title={paper ? `${paper.exam} ${paper.label}` : `${examName} practice`}
          progress={answers.length}
          total={paper ? questions.length : answers.length}
        />
        <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-16 pt-8">
          {mock && paper ? (
            <>
              <div className="flex flex-col items-center text-center">
                <Ring
                  value={mock.total}
                  max={mock.max}
                  size={148}
                  stroke={12}
                  barClass={mock.level === mock.topLevel ? "stroke-leaf" : mock.level ? "stroke-tangerine" : "stroke-tomato"}
                >
                  <span className="font-display text-5xl leading-none text-ink">{mock.total}</span>
                  <span className="text-xs font-semibold text-slate-400">of {mock.max} points</span>
                </Ring>
                <h1 className="mt-5 font-display uppercase text-ink text-5xl leading-[0.92] sm:text-6xl">
                  {mock.level ? `${mock.exam} ${mock.level}` : `Not yet ${mock.exam} ${mock.lowestLevel}`}
                </h1>
                <p className="mt-1 max-w-md text-sm text-slate-500">
                  {mock.short.length > 0
                    ? `${new Intl.ListFormat("en-GB").format(mock.short)} ${mock.short.length > 1 ? "are below their minimums" : "is below its minimum"}, and every section has to reach it. `
                    : nextMark
                      ? `${nextMark.min - mock.total} more points for ${nextMark.level} (${nextMark.min}+). `
                      : mock.passMarks.length > 1
                        ? "You reached the top level this paper can award. "
                        : `The pass mark is ${mock.passMarks[0].min}. `}
                  Estimated: every item in a section is weighted equally.{mock.note ? ` ${mock.note}` : ""}
                </p>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {mock.sections.map((s) => (
                  <StatTile key={s.id} label={s.min ? `${s.label}, at least ${s.min}` : `${s.label} · ${s.native}`} value={`${s.score}/${s.points}`} />
                ))}
                <StatTile label="Correct" value={`${answers.filter((a) => a.correct).length}/${questions.length}`} />
                <StatTile label="Time" value={formatDuration(elapsedAtEnd)} />
              </div>
            </>
          ) : (
          <>
          <div className="flex flex-col items-center text-center">
            <Ring value={correct} max={answers.length} size={132} stroke={12} barClass={pct >= 80 ? "stroke-leaf" : pct >= 60 ? "stroke-tangerine" : "stroke-tomato"}>
              <span className="font-display text-5xl leading-none text-ink">{pct}%</span>
              <span className="text-xs font-semibold text-slate-400">
                {correct}/{answers.length}
              </span>
            </Ring>
            <h1 className="mt-5 font-display uppercase text-ink text-5xl leading-[0.92] sm:text-6xl">{pct >= 80 ? "Exam-ready!" : pct >= 60 ? "Getting there!" : "Good practice!"}</h1>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Time" value={formatDuration(elapsedAtEnd)} />
            {byKind.map((k) => (
              <StatTile key={k.id} label={k.label} value={`${k.correct}/${k.total}`} />
            ))}
          </div>
          </>
          )}
          <h2 className="mb-3 mt-8 font-display uppercase text-ink text-2xl leading-none">Answer review</h2>
          {paper && answers.length < questions.length && (
            <p className="mb-3 rounded-2xl bg-lemon/50 p-3 text-sm text-ink">
              {questions.length - answers.length} questions were not reached, so they count as unanswered.
            </p>
          )}
          <ul className="space-y-2">
            {answers.map((a, i) => (
              <li key={a.q.id} className="rounded-3xl bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-ink", a.correct ? "bg-leaf" : "bg-pop-rose")}>
                    {a.correct ? <Check className="size-4" /> : <X className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold text-slate-700">
                      {paper ? (questionNumber(a.q.key) ?? i + 1) : i + 1}.{" "}
                      <span lang={lang} className="font-kr">{a.q.passage ?? a.q.prompt ?? a.q.audio_text ?? a.q.instruction}</span>
                    </p>
                    <p lang={lang} className="font-kr mt-1 text-emerald-700">
                      {CIRCLED[a.q.answer]} {a.q.options[a.q.answer]?.text}
                      {a.q.options[a.q.answer]?.translation && <span className="font-sans text-slate-400"> · {a.q.options[a.q.answer].translation}</span>}
                    </p>
                    {!a.correct &&
                      (a.chosen < 0 ? (
                        <p className="text-xs font-semibold text-rose-600">Not answered</p>
                      ) : (
                        <p lang={lang} className="font-kr text-rose-600 line-through decoration-rose-300">
                          {CIRCLED[a.chosen]} {a.q.options[a.chosen]?.text}
                        </p>
                      ))}
                    {a.q.explanation && <p className="mt-1.5 text-xs leading-relaxed text-slate-500"><Readable text={a.q.explanation} /></p>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => (paper ? startPaper(paper) : start())} className={buttonVariants({ size: "lg" })}>
              <RotateCcw className="size-4" /> {paper ? "Retake this mock test" : "New set"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPaper(null);
                setPhase("setup");
              }}
              className={buttonVariants({ size: "lg", variant: "outline" })}
            >
              {paper ? "Back to exam practice" : "Change level or section"}
            </button>
          </div>
        </div>
      </>
    );
  }

  if (!q) return <SessionSkeleton />;

  // ── Question ───────────────────────────────────────────────────────────────
  const answered = picked !== null;
  const lvl = levels.find((l) => l.slug === q.level_slug);
  const c = levelColor(lvl?.sort_order);
  const kindInfo = KINDS.find((k) => k.id === q.kind);
  const itemNo = paper ? (questionNumber(q.key) ?? index + 1) : index + 1;
  const section = paper ? sectionFor(paper.id, parsePaperKey(q.key)?.number ?? index + 1) : null;

  return (
    <>
      <SessionTopBar
        exitHref={`/${lang}/levels`}
        title={paper ? `${paper.exam} ${paper.label}` : `${examName} practice`}
        progress={index + (answered ? 1 : 0)}
        total={questions.length}
        right={
          paper ? (
            <MockTimer deadline={deadline} />
          ) : (
          <button
            type="button"
            onClick={() => setShowTranslation((s) => !s)}
            className={cn(
              "inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold transition",
              showTranslation ? "bg-brand-50 text-brand-700" : "text-slate-500 hover:bg-slate-100",
            )}
            title="Show English translation (T)"
          >
            <Languages className="size-4" /> EN
          </button>
          )
        }
      />
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-36 pt-4">
        <motion.div key={q.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-ink">Question {itemNo}</span>
            {section && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-xs font-bold text-cream">
                {section.id === "listening" ? <Headphones className="size-3" /> : <BookOpenText className="size-3" />}
                <span lang={lang} className="font-kr">{section.native}</span> {section.label}
              </span>
            )}
            {!paper && kindInfo && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-xs font-bold text-cream">
                <kindInfo.icon className="size-3" /> {kindInfo.label}
              </span>
            )}
            {!paper && lvl && <span className={cn("rounded-full px-3 py-1 text-xs font-bold", c.pop)}>{lvl.tier}, {lvl.name}</span>}
          </div>

          <div className="mt-3 rounded-[2rem] bg-card p-5 sm:p-8">
            {q.instruction && (
              <p lang={lang} className="font-kr text-[15px] font-semibold leading-relaxed text-slate-800">
                ※ {q.instruction}
                {showTranslation && q.instruction_translation && (
                  <span className="mt-0.5 block font-sans text-sm font-normal text-slate-500">{q.instruction_translation}</span>
                )}
              </p>
            )}

            {q.kind === "listening" && (
              <div className="mt-4 flex items-center gap-3 rounded-[1.5rem] bg-candy p-4">
                <button
                  type="button"
                  onClick={() => playAudio()}
                  className="grid size-14 place-items-center rounded-full bg-ink text-cream transition hover:bg-slate-700 active:scale-95"
                  aria-label="Play audio"
                >
                  <Play className="size-6 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={() => playAudio(true)}
                  className="grid size-10 place-items-center rounded-full bg-cream text-ink hover:bg-card"
                  aria-label="Play slowly"
                >
                  <Snail className="size-4" />
                </button>
                <p className="text-sm font-semibold text-ink">{answered ? "Transcript below" : "Listen carefully. You can replay it."}</p>
              </div>
            )}

            {q.kind === "listening" && answered && q.audio_text && (
              <div className="mt-3 rounded-2xl bg-slate-50 p-4">
                <p lang={lang} className="font-kr whitespace-pre-line text-[15px] leading-relaxed text-ink">{q.audio_text}</p>
                {q.audio_translation && <p className="mt-2 text-sm text-slate-500">{q.audio_translation}</p>}
              </div>
            )}

            {q.passage && (
              <div className="mt-4 rounded-2xl bg-slate-50 p-5">
                <p lang={lang} className="font-kr whitespace-pre-line text-[17px] leading-loose text-ink">{q.passage}</p>
                {(showTranslation || answered) && q.passage_translation && (
                  <p className="mt-2 border-t border-slate-200 pt-2 text-sm text-slate-500"><Readable text={q.passage_translation} /></p>
                )}
              </div>
            )}

            {q.prompt && (
              <p lang={lang} className="font-kr mt-4 whitespace-pre-line text-[15px] font-semibold text-ink">
                {q.prompt}
                {(showTranslation || answered) && q.prompt_translation && (
                  <span className="block font-sans text-sm font-normal text-slate-500">{q.prompt_translation}</span>
                )}
              </p>
            )}

            <div className="mt-5 grid gap-2">
              {q.options.map((opt, i) => {
                const isAnswer = i === q.answer;
                const isPicked = i === picked;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={answered}
                    onClick={() => choose(i)}
                    className={cn(
                      "flex items-start gap-3 rounded-3xl border-2 px-4 py-3 text-left transition",
                      !answered && "border-slate-200 hover:border-ink",
                      answered && isAnswer && "border-leaf bg-pop-emerald/25",
                      answered && isPicked && !isAnswer && "animate-shake border-tomato bg-pop-rose/25",
                      answered && !isAnswer && !isPicked && "border-slate-100 opacity-60",
                    )}
                  >
                    <span className={cn("font-kr text-lg leading-6", answered && isAnswer ? "text-ink" : "text-slate-500")}>{CIRCLED[i]}</span>
                    <span className="min-w-0 flex-1">
                      <span lang={lang} className="font-kr block text-[16px] font-medium leading-6 text-ink">{opt.text}</span>
                      {(answered || showTranslation) && opt.translation && (
                        <span className="block text-xs text-slate-500">{opt.translation}</span>
                      )}
                    </span>
                    {answered && isAnswer && <Check className="mt-0.5 size-5 text-ink" />}
                    {answered && isPicked && !isAnswer && <X className="mt-0.5 size-5 text-ink" />}
                  </button>
                );
              })}
            </div>
          </div>

          {answered && q.explanation && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("mt-4 rounded-2xl p-4 text-sm leading-relaxed", picked === q.answer ? "bg-pop-emerald/30 text-ink" : "bg-lemon/50 text-ink")}
            >
              <p className="font-bold">{picked === q.answer ? "Correct! +3 XP" : `The answer is ${CIRCLED[q.answer]}`}</p>
              <p className="mt-1"><Readable text={q.explanation} /></p>
            </motion.div>
          )}
        </motion.div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-canvas via-canvas/95 to-transparent pb-[max(env(safe-area-inset-bottom),12px)] pt-6">
        <div className="mx-auto max-w-2xl px-4">
          {paper ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => choose(-1)}
                className={buttonVariants({ size: "lg", variant: "outline", className: "flex-1" })}
              >
                <SkipForward className="size-4" /> Skip
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Hand in now? Questions you haven't reached score 0.")) finish(answers);
                }}
                className={buttonVariants({ size: "lg", variant: "ghost" })}
              >
                Hand in
              </button>
              <span className="hidden text-xs text-slate-400 sm:inline">
                <Kbd>1</Kbd>–<Kbd>{lastKey(q.options.length)}</Kbd> answer · <Kbd>R</Kbd> replay
              </span>
            </div>
          ) : answered ? (
            <button type="button" onClick={next} className={buttonVariants({ size: "xl", className: "w-full" })}>
              {index + 1 >= questions.length ? "See results" : "Next question"} <ArrowRight className="size-4" />
              <Kbd className="ml-1 border-white/40 bg-transparent text-white">Enter</Kbd>
            </button>
          ) : (
            <p className="py-3 text-center text-xs text-slate-400">
              <span className="hidden sm:inline">
                <Kbd>1</Kbd>–<Kbd>{lastKey(q.options.length)}</Kbd> answer · <Kbd>T</Kbd> translation · <Kbd>R</Kbd> replay audio
              </span>
              <span className="sm:hidden">Tap an answer · EN shows the translation</span>
            </p>
          )}
          <p className="sr-only">
            <Link href={`/${lang}/levels`}>Back to levels</Link>
          </p>
        </div>
      </div>
    </>
  );
}
