"use client";

import { ArrowDown, ArrowRight, Check, Flame, Headphones, Snail, Volume2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { clozeParts } from "@/lib/example";
import type { LessonLinks } from "@/lib/lessons/links";
import { useProgress } from "@/lib/progress/provider";
import { usePractice } from "@/lib/progress/use-practice";
import { practiceWords, type SessionWords } from "@/lib/session-words";
import { showsRomanization, spokenTerm, termSize } from "@/lib/study-text";
import { speak } from "@/lib/tts";
import type { Card, Level, Topic } from "@/lib/types";
import { cn, dayKey, escapeRegExp, sample, sameAnswer, shuffle } from "@/lib/utils";
import { Readable } from "../readable";
import { useLanguage } from "../language-context";
import { LearnThis } from "../lessons/lesson-link";
import { SessionSkeleton, SessionTopBar } from "../session-ui";
import { SessionIntro } from "../study/session-intro";
import { buttonVariants } from "../ui/button";
import { Kbd } from "../ui/primitives";
import { QuizResults, type QuizAnswer } from "./quiz-results";

export type QType = "meaning" | "reverse" | "listening" | "cloze";
type QuizMode = QType | "mixed";

interface ClozePart {
  text: string;
  blank: boolean;
}

interface QuizQuestion {
  id: string;
  type: QType;
  card: Card;
  options: Card[];
  answer: number;
  cloze?: ClozePart[];
}

const TYPE_LABEL: Record<QType, string> = {
  meaning: "Meaning",
  reverse: "Recall",
  listening: "Listening",
  cloze: "Fill the blank",
};

const PAINT: Record<QType, string> = {
  meaning: "bg-pop-emerald",
  reverse: "bg-pop-sky",
  listening: "bg-candy",
  cloze: "bg-lemon",
};

/** The example with the term blanked out: where the content marks it, or else by finding the term (or its stem). */
function clozeFor(card: Card): ClozePart[] | null {
  if (!card.example || card.type === "grammar") return null;
  if (card.example_marks) return clozeParts(card.example, card.example_marks);
  const stem = card.term.replace(/다$/, "");
  for (const t of [card.term, stem.length >= 1 && stem !== card.term ? stem : null]) {
    if (!t) continue;
    const m = card.example.match(new RegExp(escapeRegExp(t)));
    if (m && m.index !== undefined) {
      // Blank out the whole word (up to the next space/punctuation) so endings don't give it away.
      const start = m.index;
      let end = start + t.length;
      while (end < card.example.length && !/[\s.,!?·]/.test(card.example[end])) end++;
      return [
        { text: card.example.slice(0, start), blank: false },
        // Shown once answered: the dictionary form, which is what the options list.
        { text: card.term, blank: true },
        { text: card.example.slice(end), blank: false },
      ];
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

    // A synonym (채소 / 야채) would be a second right answer, so it never appears as a wrong one.
    // A word that sounds the same (他 / 她) would be a second right answer when you only hear it.
    const sound = (c: Card) => (c.pronunciation ?? c.term).replace(/[\s[\]]/g, "");
    const candidates = pool.filter((c) => c.id !== card.id && !sameAnswer(c, card) && !(type === "listening" && sound(c) === sound(card)));
    // Prefer distractors of the same kind (verb with verbs, phrase with phrases…) so guessing by shape doesn't work.
    const similar = candidates.filter((c) => c.type === card.type && (c.part_of_speech ?? "") === (card.part_of_speech ?? ""));
    const picked = sample(similar, 3);
    if (picked.length < 3) picked.push(...sample(candidates.filter((c) => !picked.includes(c)), 3 - picked.length));
    const options = shuffle([card, ...picked]);
    return { id: `${card.id}-${i}`, type, card, options, answer: options.indexOf(card), cloze: cloze ?? undefined };
  });
}

export function QuizSession({ topics, levels, lessons }: { topics: Topic[]; levels: Level[]; lessons: LessonLinks }) {
  const language = useLanguage();
  const lang = language.code;
  const search = useSearchParams();
  const topic = search.get("topic");
  const level = search.get("level");
  const ids = search.get("ids");
  const mode = (search.get("type") as QuizMode) || "mixed";
  const count = Number(search.get("count") ?? 10);
  const { store, settings, authReady } = useProgress();
  const { load, countRight } = usePractice(lang);

  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  /** The words to look through before the first question; null once the quiz is under way. */
  const [intro, setIntro] = useState<SessionWords | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [learned, setLearned] = useState(0);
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
    if (!authReady) return;
    let cancelled = false;
    (async () => {
      setQuestions(null);
      setError(null);
      try {
        const { items, pool, met } = await load({ topic, level, ids }, count, 80);
        if (cancelled) return;
        setQuestions(buildQuestions(shuffle(items), pool, mode));
        setIntro(practiceWords(items, met));
        setLearned(0);
        setIndex(0);
        setPicked(null);
        setAnswers([]);
        setCombo(0);
        recorded.current = false;
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, load, topic, level, ids, mode, count, loadKey]);

  // No question during the intro, so nothing is spoken or answered from the keyboard yet.
  const q = intro ? undefined : questions?.[index];
  const finished = !!questions && questions.length > 0 && index >= questions.length;

  const play = useCallback(
    (slow = false) => {
      if (!q) return;
      speak(spokenTerm(q.card, language.code), {
        locale: language.tts_locale,
        rate: slow ? Math.max(0.5, settings.speechRate - 0.35) : settings.speechRate,
        audioUrl: slow ? null : q.card.audio_url,
      });
    },
    [q, language.code, language.tts_locale, settings.speechRate],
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
        speak(spokenTerm(q.card, lang), { locale: language.tts_locale, rate: settings.speechRate, audioUrl: q.card.audio_url });
      }
      store
        .bumpActivity(lang, dayKey(new Date()), { quiz_answers: 1, quiz_correct: correct ? 1 : 0, xp: correct ? 2 : 0 })
        .catch((e) => toast.error(`Couldn't save: ${e.message}`));
      if (correct) {
        countRight(q.card)
          .then((now) => now && setLearned((n) => n + 1))
          .catch((e) => toast.error(`Couldn't count this word: ${e.message}`));
      }
    },
    [q, picked, store, countRight, lang, settings.autoplayAudio, settings.speechRate, language.tts_locale],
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

  if (intro) {
    // The clock starts with the first question, so looking through the words isn't timed.
    const start = () => {
      startedAt.current = Date.now();
      setIntro(null);
      window.scrollTo(0, 0);
    };
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={questions.length} />
        <SessionIntro {...intro} activity="quiz" onStart={start} />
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
          learned={learned}
          durationMs={durationMs}
          mode={mode}
          scope={{ topic, level }}
          lessons={lessons}
          onRestart={() => setLoadKey((k) => k + 1)}
          exitHref={exitHref}
        />
      </>
    );
  }

  const current = q!;
  const answered = picked !== null;
  const wasCorrect = answered && picked === current.answer;
  const showRoman = showsRomanization(settings.romanization, language.has_romanization, answered);
  // Under the words to choose from, for learners who can't read the script yet. The question is in English there, or a
  // sentence with a gap that never shows its own romanization, so this says how a word sounds and not which one is right.
  const optionRoman = language.has_romanization && showRoman;
  const size = lang === "ko" ? "text-5xl sm:text-7xl" : termSize(current.card.term, lang);
  const optionIsTerm = current.type === "reverse" || current.type === "cloze";

  const title =
    current.type === "meaning" ? (
      <>
        What does <span lang={lang} className="font-kr font-black">{current.card.term}</span> mean?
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
            <span className="inline-flex h-9 items-center gap-1 rounded-full bg-lemon px-3 text-sm font-bold text-ink animate-pop" key={combo}>
              <Flame className="size-4 fill-tomato" /> {combo}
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
              <span className="inline-flex rounded-full bg-ink px-3 py-1 text-xs font-bold text-cream">
                {TYPE_LABEL[current.type]} · {language.name}
              </span>
              <h1 className="mt-3 font-display uppercase text-ink text-3xl leading-none sm:text-4xl">{title}</h1>
            </div>

            <div className={cn("mt-5 rounded-[2rem] p-6 text-center text-ink sm:p-10", PAINT[current.type])}>
              {current.type === "meaning" && (
                <>
                  <p lang={lang} className={cn("font-kr font-black leading-tight", size)}>{current.card.term}</p>
                  {showRoman && lang === "ja" && current.card.pronunciation && (
                    <p lang="ja" className="font-kr mt-2 text-base font-bold">{current.card.pronunciation}</p>
                  )}
                  {showRoman && current.card.romanization && <p className="mt-2 text-sm font-medium text-ink/80">{current.card.romanization}</p>}
                </>
              )}
              {current.type === "reverse" && (
                <>
                  <p className="font-display text-balance text-5xl uppercase leading-[0.95] sm:text-6xl">{current.card.meaning}</p>
                  {current.card.part_of_speech && <p className="mt-2 text-sm text-ink/80">{current.card.part_of_speech}</p>}
                </>
              )}
              {current.type === "listening" && (
                <div className="flex flex-col items-center gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => play()}
                      className="grid size-20 place-items-center rounded-full bg-ink text-cream transition hover:bg-slate-700 active:scale-95"
                      aria-label="Play audio"
                    >
                      <Volume2 className="size-9" />
                    </button>
                    <button
                      type="button"
                      onClick={() => play(true)}
                      className="grid size-12 place-items-center rounded-full bg-cream transition hover:bg-card"
                      aria-label="Play slowly"
                      title="Play slowly"
                    >
                      <Snail className="size-5" />
                    </button>
                  </div>
                  {answered ? (
                    <div>
                      <p lang={lang} className="font-kr text-4xl font-black">{current.card.term}</p>
                      {optionRoman && current.card.romanization && <p className="mt-1 text-sm font-medium text-ink/80">{current.card.romanization}</p>}
                    </div>
                  ) : (
                    <p className="inline-flex items-center gap-1.5 text-sm text-ink/80">
                      <Headphones className="size-4" /> Listen, then choose the meaning
                    </p>
                  )}
                </div>
              )}
              {current.type === "cloze" && current.cloze && (
                <>
                  <p lang={lang} className="font-kr text-2xl font-bold leading-relaxed sm:text-3xl">
                    {current.cloze.map((part, i) =>
                      part.blank ? (
                        <span key={i} className="mx-1 inline-block min-w-16 rounded-lg border-b-4 border-ink bg-cream/60 px-2">
                          {answered ? part.text : "\u00a0"}
                        </span>
                      ) : (
                        part.text
                      ),
                    )}
                  </p>
                  {current.card.example_translation && <p className="mt-3 text-sm text-ink/80">{current.card.example_translation}</p>}
                </>
              )}
            </div>

            <p className="mt-5 flex items-center justify-center gap-1 text-sm font-bold text-ink">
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
                      "group relative flex min-h-20 items-center gap-3 rounded-3xl border-2 bg-card p-3.5 text-left transition",
                      !answered && "border-transparent hover:-rotate-1 hover:border-ink",
                      answered && isAnswer && "border-leaf bg-pop-emerald/25",
                      answered && isPicked && !isAnswer && "animate-shake border-tomato bg-pop-rose/25",
                      answered && !isAnswer && !isPicked && "border-transparent opacity-60",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold",
                        answered && isAnswer
                          ? "bg-leaf text-ink"
                          : answered && isPicked
                            ? "bg-pop-rose text-ink"
                            : "bg-lemon text-ink",
                      )}
                    >
                      {answered && isAnswer ? <Check className="size-4" /> : answered && isPicked ? <X className="size-4" /> : "ABCD"[i]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span lang={optionIsTerm ? lang : undefined} className={cn("block font-semibold leading-snug text-ink", optionIsTerm && "font-kr text-lg")}>
                        {optionIsTerm ? opt.term : opt.meaning}
                      </span>
                      {optionIsTerm && optionRoman && opt.romanization && <span className="block text-sm text-slate-600">{opt.romanization}</span>}
                      {answered && (
                        <span lang={optionIsTerm ? undefined : lang} className={cn("mt-0.5 block text-xs text-slate-500", !optionIsTerm && "font-kr")}>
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
                className={cn("mt-4 rounded-2xl p-4", wasCorrect ? "bg-pop-emerald/30" : "bg-pop-rose/30")}
              >
                <p className={cn("text-sm font-bold", "text-ink")}>
                  {wasCorrect ? "Correct! +2 XP" : (
                    <>
                      Not quite — <span lang={lang} className="font-kr">{current.card.term}</span> means “{current.card.meaning}”.
                    </>
                  )}
                </p>
                {current.card.example && current.type !== "cloze" && (
                  <p className="mt-2 text-sm text-slate-600">
                    <span lang={lang} className="font-kr font-medium text-ink">{current.card.example}</span>
                    {current.card.example_translation && <span className="block text-slate-500">{current.card.example_translation}</span>}
                  </p>
                )}
                {!wasCorrect && current.card.mnemonic && <p className="mt-2 text-xs text-slate-500">💡 <Readable text={current.card.mnemonic} /></p>}
                {!wasCorrect && <LearnThis card={current.card} links={lessons} className="mt-1" />}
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
              <Kbd className="ml-1 border-current/30 bg-transparent text-current">Enter</Kbd>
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
