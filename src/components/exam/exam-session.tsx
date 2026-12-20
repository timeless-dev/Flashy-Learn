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
  Trophy,
  Type,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { levelColor } from "@/lib/colors";
import { parsePaperKey, scorePaper, sectionFor } from "@/lib/mock-papers";
import { useProgress } from "@/lib/progress/provider";
import { speak, stopSpeaking } from "@/lib/tts";
import type { Exam, Level, MockPaper, Question, QuestionKind, QuestionStats } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { cn, dayKey, formatDuration } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { SessionSkeleton, SessionTopBar, StatTile } from "../session-ui";
import { buttonVariants } from "../ui/button";
import { Kbd, Ring } from "../ui/primitives";

const CIRCLED = ["①", "②", "③", "④", "⑤"];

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

/** Speak a dialogue without reading out the "남자:" / "여자:" speaker labels. */
function spokenText(text: string) {
  return text.replace(/(남자|여자|남|여|[A-Z가-힣]{1,3})\s*[:：]\s*/g, " ").replace(/\s+/g, " ").trim();
}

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
      if (picked === null && ["1", "2", "3", "4"].includes(e.key)) choose(Number(e.key) - 1);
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
            <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-indigo-50 text-indigo-600">
              <FileCheck2 className="size-8" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-ink">{examName} practice</h1>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Exam-style questions with instant feedback and explanations. Testing yourself is one of the most effective ways to learn.
            </p>
          </div>

          {papers.length > 0 && (
            <>
              <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wider text-slate-400">Full mock test</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {papers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={phase === "loading"}
                    onClick={() => startPaper(p)}
                    className="group flex items-start gap-3 rounded-2xl border-2 border-slate-200 bg-white p-4 text-left transition hover:border-brand-300 hover:bg-brand-50/40 disabled:opacity-60"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-brand-100">
                      <Trophy className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-ink">
                        {p.exam} · {p.label}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {p.total} questions · {p.minutes} min · scored out of 200
                      </span>
                      <span className="mt-1 block text-[11px] text-slate-400">
                        Listening {p.listening} · Reading {p.reading}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Same format and timing as the real test. Answers are revealed at the end, with an estimated score and level.
              </p>
              <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wider text-slate-400">Or practise by level</h2>
            </>
          )}
          {papers.length === 0 && <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wider text-slate-400">Level</h2>}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setLevel(null)}
              className={cn(
                "w-full rounded-2xl border-2 bg-white px-4 py-3 text-left text-sm font-semibold transition",
                !level ? "border-brand-400 ring-4 ring-brand-100" : "border-slate-200 hover:border-slate-300",
              )}
            >
              All levels <span className="font-normal text-slate-400">· {levelCount(null)} questions</span>
            </button>
            {tiers.map(([tier, ls]) => (
              <div key={tier}>
                <p className="mb-1.5 text-xs font-semibold text-slate-500">{tier}</p>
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
                          "rounded-2xl border-2 bg-white p-3 text-left transition disabled:opacity-40",
                          level === l.slug ? "border-brand-400 ring-4 ring-brand-100" : "border-slate-200 hover:border-slate-300",
                        )}
                      >
                        <span className={cn("text-sm font-bold", c.text)}>{l.name}</span>
                        <span className="block text-[11px] text-slate-400">{n} questions</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wider text-slate-400">Section</h2>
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
                    "flex flex-col items-start rounded-2xl border-2 bg-white p-3 text-left transition disabled:opacity-40",
                    kind === k.id ? "border-brand-400 ring-4 ring-brand-100" : "border-slate-200 hover:border-slate-300",
                  )}
                >
                  <Icon className="size-4 text-brand-600" />
                  <span className="mt-1.5 text-sm font-bold text-ink">{k.label}</span>
                  <span className="text-[11px] text-slate-400">{n} questions</span>
                </button>
              );
            })}
          </div>

          <h2 className="mb-2 mt-8 text-xs font-bold uppercase tracking-wider text-slate-400">Length</h2>
          <div className="flex gap-2">
            {[5, 10, 20].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCount(n)}
                className={cn(
                  "h-11 flex-1 rounded-2xl border-2 bg-white text-sm font-bold transition",
                  count === n ? "border-brand-400 text-brand-700 ring-4 ring-brand-100" : "border-slate-200 text-slate-600 hover:border-slate-300",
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
                  barClass={mock.level === "Level 2" ? "stroke-emerald-500" : mock.level ? "stroke-amber-400" : "stroke-rose-400"}
                >
                  <span className="text-4xl font-black text-ink">{mock.total}</span>
                  <span className="text-xs font-semibold text-slate-400">of {mock.max} points</span>
                </Ring>
                <h1 className="mt-5 text-3xl font-extrabold text-ink">
                  {mock.level ? `${mock.exam} ${mock.level}` : `Not yet ${mock.exam} Level 1`}
                </h1>
                <p className="mt-1 max-w-md text-sm text-slate-500">
                  {nextMark
                    ? `${nextMark.min - mock.total} more points for ${nextMark.level} (${nextMark.min}+). `
                    : "You reached the top level this paper can award. "}
                  Estimated: every item in a section is weighted equally.
                </p>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {mock.sections.map((s) => (
                  <StatTile key={s.id} label={`${s.label} · ${s.native}`} value={`${s.score}/${s.points}`} />
                ))}
                <StatTile label="Correct" value={`${answers.filter((a) => a.correct).length}/${questions.length}`} />
                <StatTile label="Time" value={formatDuration(elapsedAtEnd)} />
              </div>
            </>
          ) : (
          <>
          <div className="flex flex-col items-center text-center">
            <Ring value={correct} max={answers.length} size={132} stroke={12} barClass={pct >= 80 ? "stroke-emerald-500" : pct >= 60 ? "stroke-amber-400" : "stroke-rose-400"}>
              <span className="text-4xl font-black text-ink">{pct}%</span>
              <span className="text-xs font-semibold text-slate-400">
                {correct}/{answers.length}
              </span>
            </Ring>
            <h1 className="mt-5 text-3xl font-extrabold text-ink">{pct >= 80 ? "Exam-ready!" : pct >= 60 ? "Getting there!" : "Good practice!"}</h1>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Time" value={formatDuration(elapsedAtEnd)} />
            {byKind.map((k) => (
              <StatTile key={k.id} label={k.label} value={`${k.correct}/${k.total}`} />
            ))}
          </div>
          </>
          )}
          <h2 className="mb-3 mt-8 text-sm font-bold text-ink">Answer review</h2>
          {paper && answers.length < questions.length && (
            <p className="mb-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
              {questions.length - answers.length} questions were not reached, so they count as unanswered.
            </p>
          )}
          <ul className="space-y-2">
            {answers.map((a, i) => (
              <li key={a.q.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200/70">
                <div className="flex items-start gap-3">
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-white", a.correct ? "bg-emerald-500" : "bg-rose-500")}>
                    {a.correct ? <Check className="size-4" /> : <X className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold text-slate-700">
                      {paper ? (parsePaperKey(a.q.key)?.number ?? i + 1) : i + 1}.{" "}
                      <span className="font-kr">{a.q.passage ?? a.q.prompt ?? a.q.audio_text ?? a.q.instruction}</span>
                    </p>
                    <p className="font-kr mt-1 text-emerald-700">
                      {CIRCLED[a.q.answer]} {a.q.options[a.q.answer]?.text}
                      {a.q.options[a.q.answer]?.translation && <span className="font-sans text-slate-400"> · {a.q.options[a.q.answer].translation}</span>}
                    </p>
                    {!a.correct &&
                      (a.chosen < 0 ? (
                        <p className="text-xs font-semibold text-rose-600">Not answered</p>
                      ) : (
                        <p className="font-kr text-rose-600 line-through decoration-rose-300">
                          {CIRCLED[a.chosen]} {a.q.options[a.chosen]?.text}
                        </p>
                      ))}
                    {a.q.explanation && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{a.q.explanation}</p>}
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
  const itemNo = paper ? (parsePaperKey(q.key)?.number ?? index + 1) : index + 1;
  const section = paper ? sectionFor(paper.id, itemNo) : null;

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
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                {section.id === "listening" ? <Headphones className="size-3" /> : <BookOpenText className="size-3" />}
                <span className="font-kr">{section.native}</span> {section.label}
              </span>
            )}
            {!paper && kindInfo && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                <kindInfo.icon className="size-3" /> {kindInfo.label}
              </span>
            )}
            {!paper && lvl && <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-bold", c.soft, c.text)}>{lvl.tier} · {lvl.name}</span>}
          </div>

          <div className="mt-3 rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-card sm:p-7">
            {q.instruction && (
              <p className="font-kr text-[15px] font-semibold leading-relaxed text-slate-800">
                ※ {q.instruction}
                {showTranslation && q.instruction_translation && (
                  <span className="mt-0.5 block font-sans text-sm font-normal text-slate-500">{q.instruction_translation}</span>
                )}
              </p>
            )}

            {q.kind === "listening" && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-pink-50 p-4">
                <button
                  type="button"
                  onClick={() => playAudio()}
                  className="grid size-14 place-items-center rounded-full bg-pink-500 text-white shadow-lift transition hover:bg-pink-600 active:scale-95"
                  aria-label="Play audio"
                >
                  <Play className="size-6 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={() => playAudio(true)}
                  className="grid size-10 place-items-center rounded-full bg-white text-pink-600 ring-1 ring-pink-200 hover:bg-pink-100"
                  aria-label="Play slowly"
                >
                  <Snail className="size-4" />
                </button>
                <p className="text-sm text-pink-800">{answered ? "Transcript below" : "Listen carefully. You can replay it."}</p>
              </div>
            )}

            {q.kind === "listening" && answered && q.audio_text && (
              <div className="mt-3 rounded-2xl bg-slate-50 p-4">
                <p className="font-kr whitespace-pre-line text-[15px] leading-relaxed text-ink">{q.audio_text}</p>
                {q.audio_translation && <p className="mt-2 text-sm text-slate-500">{q.audio_translation}</p>}
              </div>
            )}

            {q.passage && (
              <div className="mt-4 rounded-2xl border-2 border-slate-200 bg-slate-50/50 p-4">
                <p className="font-kr whitespace-pre-line text-[17px] leading-loose text-ink">{q.passage}</p>
                {(showTranslation || answered) && q.passage_translation && (
                  <p className="mt-2 border-t border-slate-200 pt-2 text-sm text-slate-500">{q.passage_translation}</p>
                )}
              </div>
            )}

            {q.prompt && (
              <p className="font-kr mt-4 text-[15px] font-semibold text-ink">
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
                      "flex items-start gap-3 rounded-2xl border-2 px-4 py-3 text-left transition",
                      !answered && "border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40",
                      answered && isAnswer && "border-emerald-400 bg-emerald-50",
                      answered && isPicked && !isAnswer && "animate-shake border-rose-400 bg-rose-50",
                      answered && !isAnswer && !isPicked && "border-slate-100 opacity-60",
                    )}
                  >
                    <span className={cn("font-kr text-lg leading-6", answered && isAnswer ? "text-emerald-600" : "text-slate-400")}>{CIRCLED[i]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="font-kr block text-[16px] font-medium leading-6 text-ink">{opt.text}</span>
                      {(answered || showTranslation) && opt.translation && (
                        <span className="block text-xs text-slate-500">{opt.translation}</span>
                      )}
                    </span>
                    {answered && isAnswer && <Check className="mt-0.5 size-5 text-emerald-500" />}
                    {answered && isPicked && !isAnswer && <X className="mt-0.5 size-5 text-rose-500" />}
                  </button>
                );
              })}
            </div>
          </div>

          {answered && q.explanation && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("mt-4 rounded-2xl p-4 text-sm leading-relaxed", picked === q.answer ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900")}
            >
              <p className="font-bold">{picked === q.answer ? "Correct! +3 XP" : `The answer is ${CIRCLED[q.answer]}`}</p>
              <p className="mt-1">{q.explanation}</p>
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
                <Kbd>1</Kbd>–<Kbd>4</Kbd> answer · <Kbd>R</Kbd> replay
              </span>
            </div>
          ) : answered ? (
            <button type="button" onClick={next} className={buttonVariants({ size: "xl", className: "w-full" })}>
              {index + 1 >= questions.length ? "See results" : "Next question"} <ArrowRight className="size-4" />
              <Kbd className="ml-1 border-white/30 bg-white/10 text-white/80">Enter</Kbd>
            </button>
          ) : (
            <p className="py-3 text-center text-xs text-slate-400">
              <span className="hidden sm:inline">
                <Kbd>1</Kbd>–<Kbd>4</Kbd> answer · <Kbd>T</Kbd> translation · <Kbd>R</Kbd> replay audio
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
