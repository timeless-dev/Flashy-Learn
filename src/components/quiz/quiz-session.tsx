"use client";

import { ArrowDown, ArrowRight, Check, Flame, Headphones, Snail, Volume2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useProgress } from "@/lib/progress/provider";
import { speak } from "@/lib/tts";
import type { Card, Level, Topic } from "@/lib/types";
import { cn, dayKey, escapeRegExp, sample, shuffle } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { SessionSkeleton, SessionTopBar } from "../session-ui";
import { buttonVariants } from "../ui/button";
import { Kbd } from "../ui/primitives";
import { QuizResults, type QuizAnswer } from "./quiz-results";

export type QType = "meaning" | "reverse" | "listening" | "cloze";
type QuizMode = QType | "mixed";

interface QuizQuestion {
  id: string;
  type: QType;
  card: Card;
  options: Card[];
  answer: number;
  cloze?: { before: string; after: string };
}

const TYPE_LABEL: Record<QType, string> = {
  meaning: "Meaning",
  reverse: "Recall",
  listening: "Listening",
  cloze: "Fill the blank",
};

const GRADIENTS: Record<QType, string> = {
  meaning: "from-emerald-400 to-teal-600",
  reverse: "from-sky-400 to-indigo-500",
  listening: "from-pink-400 to-fuchsia-600",
  cloze: "from-amber-400 to-orange-500",
};

/** Find the term (or its stem) inside the example sentence for a cloze question. */
function clozeFor(card: Card): { before: string; after: string } | null {
  if (!card.example || card.type === "grammar") return null;
  const stem = card.term.replace(/다$/, "");
  for (const t of [card.term, stem.length >= 1 && stem !== card.term ? stem : null]) {
    if (!t) continue;
    const m = card.example.match(new RegExp(escapeRegExp(t)));
    if (m && m.index !== undefined) {
      // Blank out the whole word (up to the next space/punctuation) so endings don't give it away.
      const start = m.index;
      let end = start + t.length;
      while (end < card.example.length && !/[\s.,!?·]/.test(card.example[end])) end++;
      return { before: card.example.slice(0, start), after: card.example.slice(end) };
    }
  }
  return null;
}

function buildQuestions(items: Card[], pool: Card[], mode: QuizMode): QuizQuestion[] {
  return items.map((card, i) => {
    const cloze = clozeFor(card);
    let type: QType =
      mode === "mixed" ? (shuffle(["meaning", "reverse", "listening", ...(cloze ? (["cloze"] as QType[]) : [])])[0] as QType) : mode;
    if (type === "cloze" && !cloze) type = "meaning";

    const candidates = pool.filter(
      (c) => c.id !== card.id && c.meaning.toLowerCase() !== card.meaning.toLowerCase() && c.term !== card.term,
    );
    // Prefer distractors of the same kind (verb with verbs, phrase with phrases…) so guessing by shape doesn't work.
    const similar = candidates.filter((c) => c.type === card.type && (c.part_of_speech ?? "") === (card.part_of_speech ?? ""));
    const picked = sample(similar, 3);
    if (picked.length < 3) picked.push(...sample(candidates.filter((c) => !picked.includes(c)), 3 - picked.length));
    const options = shuffle([card, ...picked]);
    return { id: `${card.id}-${i}`, type, card, options, answer: options.indexOf(card), cloze: cloze ?? undefined };
  });
}

export function QuizSession({ topics, levels }: { topics: Topic[]; levels: Level[] }) {
  const language = useLanguage();
  const lang = language.code;
  const search = useSearchParams();
  const topic = search.get("topic");
  const level = search.get("level");
  const ids = search.get("ids");
  const mode = (search.get("type") as QuizMode) || "mixed";
  const count = Number(search.get("count") ?? 10);
  const { store, settings, notifyChange, authReady } = useProgress();

  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [combo, setCombo] = useState(0);
  const [loadKey, setLoadKey] = useState(0);
  const startedAt = useRef(0);
  const [durationMs, setDurationMs] = useState(0);
  const recorded = useRef(false);

  const topicObj = topics.find((t) => t.slug === topic);
  const levelObj = levels.find((l) => l.slug === level);
  const scopeLabel = ids ? "Your words" : topicObj?.name ?? (levelObj ? `${levelObj.tier ?? ""} ${levelObj.name}`.trim() : `All ${language.name}`);
  const exitHref = topicObj ? `/${lang}/topics/${topicObj.slug}` : levelObj ? `/${lang}/levels/${levelObj.slug}` : `/${lang}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setQuestions(null);
      setError(null);
      try {
        const params = new URLSearchParams({ count: String(count), pool: "80" });
        if (topic) params.set("topic", topic);
        if (level) params.set("level", level);
        if (ids) params.set("ids", ids);
        const res = await fetch(`/api/${lang}/practice?${params}`);
        const data = (await res.json()) as { items?: Card[]; pool?: Card[]; error?: string };
        if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
        if (cancelled) return;
        setQuestions(buildQuestions(shuffle(data.items ?? []), data.pool ?? [], mode));
        setIndex(0);
        setPicked(null);
        setAnswers([]);
        setCombo(0);
        recorded.current = false;
        startedAt.current = Date.now();
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lang, topic, level, ids, mode, count, loadKey]);

  useEffect(() => () => notifyChange(), [notifyChange]);

  const q = questions?.[index];
  const finished = !!questions && questions.length > 0 && index >= questions.length;

  const play = useCallback(
    (slow = false) => {
      if (!q) return;
      speak(q.card.term, {
        locale: language.tts_locale,
        rate: slow ? Math.max(0.5, settings.speechRate - 0.35) : settings.speechRate,
        audioUrl: slow ? null : q.card.audio_url,
      });
    },
    [q, language.tts_locale, settings.speechRate],
  );

  // Listening questions speak on arrival.
  useEffect(() => {
    if (q?.type === "listening" && picked === null) {
      const t = window.setTimeout(() => play(), 250);
      return () => window.clearTimeout(t);
    }
  }, [q?.id, q?.type, picked, play]);

  const choose = useCallback(
    (i: number) => {
      if (!q || picked !== null || i >= q.options.length) return;
      const correct = i === q.answer;
      setPicked(i);
      setCombo((c) => (correct ? c + 1 : 0));
      setAnswers((a) => [...a, { card: q.card, type: q.type, correct, chosen: q.options[i] }]);
      if (q.type !== "listening" && settings.autoplayAudio) {
        speak(q.card.term, { locale: language.tts_locale, rate: settings.speechRate, audioUrl: q.card.audio_url });
      }
      store
        .bumpActivity(lang, dayKey(new Date()), { quiz_answers: 1, quiz_correct: correct ? 1 : 0, xp: correct ? 2 : 0 })
        .catch((e) => toast.error(`Couldn't save: ${e.message}`));
    },
    [q, picked, store, lang, settings.autoplayAudio, settings.speechRate, language.tts_locale],
  );

  const next = useCallback(() => {
    if (picked === null) return;
    if (questions && index + 1 >= questions.length) setDurationMs(Date.now() - startedAt.current);
    setPicked(null);
    setIndex((i) => i + 1);
  }, [picked, questions, index]);

  // Save the attempt once at the end.
  useEffect(() => {
    if (!finished || recorded.current || !questions) return;
    recorded.current = true;
    store
      .recordQuiz({
        language_code: lang,
        mode,
        topic_slug: topic,
        level_slug: level,
        total: answers.length,
        correct: answers.filter((a) => a.correct).length,
        duration_ms: durationMs,
      })
      .catch(() => {});
  }, [finished, questions, answers, store, lang, mode, topic, level, durationMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !q) return;
      const k = e.key.toLowerCase();
      const idx = ["1", "2", "3", "4"].indexOf(k) >= 0 ? Number(k) - 1 : ["a", "b", "c", "d"].indexOf(k);
      if (picked === null && idx >= 0) choose(idx);
      else if (picked !== null && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        next();
      } else if (k === "r") play();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, picked, choose, next, play]);

  if (!authReady || (!questions && !error)) {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={count} />
        <SessionSkeleton />
      </>
    );
  }

  if (error || !questions || questions.length === 0) {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={1} />
        <div className="mx-auto max-w-md px-4 pt-24 text-center">
          <p className="text-lg font-bold text-ink">{error ? "Couldn't load the quiz" : "No words here yet"}</p>
          <p className="mt-1 text-sm text-slate-500">{error ?? "This deck has no cards. Seed some content first."}</p>
          {error && (
            <button type="button" onClick={() => setLoadKey((k) => k + 1)} className={buttonVariants({ className: "mt-6" })}>
              Try again
            </button>
          )}
        </div>
      </>
    );
  }

  if (finished) {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={questions.length} total={questions.length} />
        <QuizResults
          lang={lang}
          answers={answers}
          durationMs={durationMs}
          mode={mode}
          scope={{ topic, level }}
          onRestart={() => setLoadKey((k) => k + 1)}
          exitHref={exitHref}
        />
      </>
    );
  }

  const current = q!;
  const answered = picked !== null;
  const wasCorrect = answered && picked === current.answer;
  const showRoman = settings.romanization === "always" || (settings.romanization === "after-reveal" && answered);
  const optionIsTerm = current.type === "reverse" || current.type === "cloze";

  const title =
    current.type === "meaning" ? (
      <>
        What does <span className="font-kr text-emerald-600">{current.card.term}</span> mean?
      </>
    ) : current.type === "reverse" ? (
      <>How do you say this in {language.name}?</>
    ) : current.type === "listening" ? (
      <>What did you hear?</>
    ) : (
      <>Fill in the blank</>
    );

  return (
    <>
      <SessionTopBar
        exitHref={exitHref}
        title={scopeLabel}
        progress={index + (answered ? 1 : 0)}
        total={questions.length}
        right={
          combo >= 2 ? (
            <span className="inline-flex h-9 items-center gap-1 rounded-xl bg-orange-50 px-2.5 text-sm font-bold text-orange-600 animate-pop" key={combo}>
              <Flame className="size-4 fill-orange-400" /> {combo}
            </span>
          ) : null
        }
      />
      <div className="mx-auto w-full max-w-xl flex-1 px-4 pb-36 pt-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
          >
            <div className="text-center">
              <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                {TYPE_LABEL[current.type]} · {language.name}
              </span>
              <h1 className="mt-3 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{title}</h1>
            </div>

            <div className={cn("mt-5 rounded-[1.75rem] bg-gradient-to-br p-6 text-center text-white shadow-lift sm:p-8", GRADIENTS[current.type])}>
              {current.type === "meaning" && (
                <>
                  <p className="font-kr text-5xl font-black leading-tight drop-shadow-sm sm:text-6xl">{current.card.term}</p>
                  {showRoman && current.card.romanization && <p className="mt-2 text-sm font-medium text-white/80">{current.card.romanization}</p>}
                </>
              )}
              {current.type === "reverse" && (
                <>
                  <p className="text-3xl font-extrabold leading-tight text-balance sm:text-4xl">{current.card.meaning}</p>
                  {current.card.part_of_speech && <p className="mt-2 text-sm text-white/80">{current.card.part_of_speech}</p>}
                </>
              )}
              {current.type === "listening" && (
                <div className="flex flex-col items-center gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => play()}
                      className="grid size-20 place-items-center rounded-full bg-white/20 ring-4 ring-white/30 transition hover:bg-white/30 active:scale-95"
                      aria-label="Play audio"
                    >
                      <Volume2 className="size-9" />
                    </button>
                    <button
                      type="button"
                      onClick={() => play(true)}
                      className="grid size-12 place-items-center rounded-full bg-white/15 transition hover:bg-white/25"
                      aria-label="Play slowly"
                      title="Play slowly"
                    >
                      <Snail className="size-5" />
                    </button>
                  </div>
                  {answered ? (
                    <p className="font-kr text-4xl font-black">{current.card.term}</p>
                  ) : (
                    <p className="inline-flex items-center gap-1.5 text-sm text-white/80">
                      <Headphones className="size-4" /> Listen, then choose the meaning
                    </p>
                  )}
                </div>
              )}
              {current.type === "cloze" && current.cloze && (
                <>
                  <p className="font-kr text-2xl font-bold leading-relaxed sm:text-3xl">
                    {current.cloze.before}
                    <span className="mx-1 inline-block min-w-16 rounded-lg border-b-4 border-white/70 bg-white/15 px-2">
                      {answered ? current.card.term : "\u00a0"}
                    </span>
                    {current.cloze.after}
                  </p>
                  {current.card.example_translation && <p className="mt-3 text-sm text-white/85">{current.card.example_translation}</p>}
                </>
              )}
            </div>

            <p className="mt-5 flex items-center justify-center gap-1 text-xs font-semibold text-emerald-700">
              Choose the correct {optionIsTerm ? "word" : "meaning"} <ArrowDown className="size-3.5" />
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {current.options.map((opt, i) => {
                const isAnswer = i === current.answer;
                const isPicked = i === picked;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={answered}
                    onClick={() => choose(i)}
                    className={cn(
                      "group relative flex min-h-20 items-center gap-3 rounded-2xl border-2 bg-white p-3.5 text-left transition",
                      !answered && "border-slate-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-soft",
                      answered && isAnswer && "border-emerald-400 bg-emerald-50",
                      answered && isPicked && !isAnswer && "animate-shake border-rose-400 bg-rose-50",
                      answered && !isAnswer && !isPicked && "border-slate-100 opacity-60",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold",
                        answered && isAnswer
                          ? "bg-emerald-500 text-white"
                          : answered && isPicked
                            ? "bg-rose-500 text-white"
                            : "bg-emerald-50 text-emerald-700",
                      )}
                    >
                      {answered && isAnswer ? <Check className="size-4" /> : answered && isPicked ? <X className="size-4" /> : "ABCD"[i]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block font-semibold leading-snug text-ink", optionIsTerm && "font-kr text-lg")}>
                        {optionIsTerm ? opt.term : opt.meaning}
                      </span>
                      {answered && (
                        <span className={cn("mt-0.5 block text-xs text-slate-500", !optionIsTerm && "font-kr")}>
                          {optionIsTerm ? opt.meaning : opt.term}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {answered && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn("mt-4 rounded-2xl p-4", wasCorrect ? "bg-emerald-50 ring-1 ring-emerald-200" : "bg-rose-50 ring-1 ring-rose-200")}
              >
                <p className={cn("text-sm font-bold", wasCorrect ? "text-emerald-700" : "text-rose-700")}>
                  {wasCorrect ? "Correct! +2 XP" : (
                    <>
                      Not quite — <span className="font-kr">{current.card.term}</span> means “{current.card.meaning}”.
                    </>
                  )}
                </p>
                {current.card.example && current.type !== "cloze" && (
                  <p className="mt-2 text-sm text-slate-600">
                    <span className="font-kr font-medium text-ink">{current.card.example}</span>
                    {current.card.example_translation && <span className="block text-slate-500">{current.card.example_translation}</span>}
                  </p>
                )}
                {!wasCorrect && current.card.mnemonic && <p className="mt-2 text-xs text-slate-500">💡 {current.card.mnemonic}</p>}
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-canvas via-canvas/95 to-transparent pb-[max(env(safe-area-inset-bottom),12px)] pt-6">
        <div className="mx-auto max-w-xl px-4">
          {answered ? (
            <button type="button" onClick={next} className={buttonVariants({ size: "xl", variant: wasCorrect ? "success" : "primary", className: "w-full" })}>
              {index + 1 >= questions.length ? "See results" : "Continue"} <ArrowRight className="size-4" />
              <Kbd className="ml-1 border-white/30 bg-white/10 text-white/80">Enter</Kbd>
            </button>
          ) : (
            <p className="py-3 text-center text-xs text-slate-400">
              <span className="hidden sm:inline">
                Press <Kbd>1</Kbd>–<Kbd>4</Kbd> or <Kbd>A</Kbd>–<Kbd>D</Kbd> to answer · <Kbd>R</Kbd> replay audio
              </span>
              <span className="sm:hidden">Tap an answer</span>
            </p>
          )}
        </div>
      </div>
    </>
  );
}
