"use client";

import { ArrowRight, Headphones, Layers, Loader2, RotateCcw, Snail, Trophy, Volume2, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { finishRankedExam, startRankedExam, type RankedAttempt, type RankedKind, type RankedResult } from "@/lib/ranked";
import { RANKED_SIZE } from "@/lib/ranked-size";
import { mediaUrl } from "@/lib/supabase/config";
import { mixedReading } from "@/lib/study-text";
import { hasVoice, speak, stopSpeaking } from "@/lib/tts";
import type { Language } from "@/lib/types";
import { cn, dayKey, pluralize, scopeQuery } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { FRIENDS } from "../landing/languages/friends";
import { SessionSkeleton, SessionTopBar, StatTile } from "../session-ui";
import { Button, buttonVariants } from "../ui/button";
import { Kbd } from "../ui/primitives";
import { NicknameForm } from "./nickname-form";
import { useRankedStatus } from "./use-ranked";

const PAINT: Record<RankedKind, string> = { meaning: "bg-lemon", reverse: "bg-pop-sky", listening: "bg-candy" };
const ASK: Record<RankedKind, string> = { meaning: "What does it mean?", reverse: "Which word is it?", listening: "What did you hear?" };

// Answers so far, so a refresh doesn't lose them. The questions stay on the server.
const savedKey = (attempt: string) => `flashy:v1:ranked:${attempt}`;
function readSaved(a: RankedAttempt): number[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(savedKey(a.attempt)) ?? "[]");
    return Array.isArray(v) ? v.slice(0, a.questions.length) : [];
  } catch {
    return [];
  }
}
function save(attempt: string, answers: number[] | null) {
  try {
    if (answers) sessionStorage.setItem(savedKey(attempt), JSON.stringify(answers));
    else sessionStorage.removeItem(savedKey(attempt));
  } catch {
    /* private mode: the exam still works, it just can't survive a refresh */
  }
}

export function RankedSession({ language }: { language: Language }) {
  const lang = language.code;
  const number = Number(useSearchParams().get("exam") ?? 1);
  const { store, notifyChange } = useProgress();
  const { status, error: statusError, loading, reload, signedIn } = useRankedStatus(lang);
  const [listening, setListening] = useState(true);
  const [voice, setVoice] = useState<boolean | null>(null);
  const [exam, setExam] = useState<RankedAttempt | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [result, setResult] = useState<RankedResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const home = `/${lang}/leaderboard`;
  const title = `Ranked exam ${number}`;

  useEffect(() => {
    let off = false;
    hasVoice(language.tts_locale).then((v) => !off && setVoice(v));
    return () => {
      off = true;
      stopSpeaking();
    };
  }, [language.tts_locale]);

  const finish = useCallback(
    async (attempt: string, all: number[]) => {
      setBusy(true);
      setError(null);
      try {
        const r = await finishRankedExam(attempt, all);
        save(attempt, null);
        setResult(r);
        // Counts towards the daily goal and streak like any other quiz.
        store
          .bumpActivity(lang, dayKey(new Date()), { quiz_answers: r.total, quiz_correct: r.score, xp: r.score * 2 })
          .then(notifyChange)
          .catch(() => {});
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [store, lang, notifyChange],
  );

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const a = await startRankedExam(lang, number, listening && voice === true);
      setExam(a);
      const saved = readSaved(a);
      setAnswers(saved);
      setResult(null);
      // Everything was answered but never arrived: send it now.
      if (saved.length === a.questions.length) await finish(a.attempt, saved);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const answer = useCallback(
    (choice: number) => {
      if (!exam) return;
      const all = [...answers, choice];
      setAnswers(all);
      save(exam.attempt, all);
      if (all.length === exam.questions.length) finish(exam.attempt, all);
    },
    [exam, answers, finish],
  );

  if (result) {
    return (
      <>
        <SessionTopBar exitHref={home} title={title} progress={result.total} total={result.total} />
        <Results language={language} result={result} busy={busy} error={error} onRetry={start} />
      </>
    );
  }

  if (exam && answers.length < exam.questions.length) {
    return (
      <>
        <SessionTopBar exitHref={home} title={title} progress={answers.length} total={exam.questions.length} />
        <Question key={`${exam.attempt}-${answers.length}`} exam={exam} index={answers.length} language={language} onAnswer={answer} />
      </>
    );
  }

  if (exam) {
    return (
      <>
        <SessionTopBar exitHref={home} title={title} progress={exam.questions.length} total={exam.questions.length} />
        <Panel title={busy || !error ? "Marking your exam" : "Not sent yet"}>
          {busy || !error ? (
            <Loader2 className="mx-auto size-8 animate-spin" aria-label="Loading" />
          ) : (
            <>
              <p role="alert">{error} Your answers are safe on this device.</p>
              <Button variant="dark" size="xl" className="mt-6 w-full" onClick={() => finish(exam.attempt, answers)}>
                Send again
              </Button>
            </>
          )}
        </Panel>
      </>
    );
  }

  const mine = status?.exams.find((e) => e.number === number);
  const top = <SessionTopBar exitHref={home} title={title} progress={0} total={mine?.total ?? RANKED_SIZE} />;

  if (loading || (signedIn && voice === null)) {
    return (
      <>
        {top}
        <SessionSkeleton />
      </>
    );
  }
  if (!signedIn) {
    return (
      <>
        {top}
        <Panel title="Sign in first">
          <p>Ranked exams are saved to your account so your points can go on the leaderboard.</p>
          <Link href={`/login?next=${encodeURIComponent(`/${lang}/ranked?exam=${number}`)}`} className={buttonVariants({ variant: "dark", size: "xl", className: "mt-6 w-full" })}>
            Sign in
          </Link>
        </Panel>
      </>
    );
  }
  if (!status) {
    return (
      <>
        {top}
        <Panel title="Couldn’t load the exam">
          <p>{statusError?.message}</p>
          <Button variant="dark" size="xl" className="mt-6 w-full" onClick={reload}>
            Try again
          </Button>
        </Panel>
      </>
    );
  }
  if (!mine) {
    return (
      <>
        {top}
        <Panel title="Still locked">
          <p>
            You’ve learned {status.waiting} of the {RANKED_SIZE} words that unlock exam {(status.exams[0]?.number ?? 0) + 1}.
          </p>
          <Link href={`/${lang}/study`} className={buttonVariants({ variant: "dark", size: "xl", className: "mt-6 w-full" })}>
            Learn more words
          </Link>
        </Panel>
      </>
    );
  }
  if (!status.nickname) {
    return (
      <>
        {top}
        <Panel title="Who’s playing?">
          <NicknameForm onSaved={reload} />
        </Panel>
      </>
    );
  }

  return (
    <>
      {top}
      <Panel title={title}>
        <p>
          {mine.total} questions on words you’ve learned. You’ll see what was right and wrong at the end.
          {mine.tries > 0 && ` Your best run is ${mine.best} of ${mine.total}.`}
        </p>
        {voice ? (
          <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-cream px-4 py-3 text-left">
            <span>
              <span className="block font-bold">Listening questions</span>
              <span className="block text-sm">Turn off if you can’t use sound right now.</span>
            </span>
            <input type="checkbox" role="switch" checked={listening} onChange={(e) => setListening(e.target.checked)} className="size-6 shrink-0 accent-ink" />
          </label>
        ) : (
          <p className="mt-5 rounded-2xl bg-cream px-4 py-3 text-sm">
            This device has no {language.name} voice, so there are no listening questions.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-2xl bg-pop-rose px-4 py-3 text-sm">
            {error}
          </p>
        )}
        <Button variant="dark" size="xl" className="mt-6 w-full" onClick={start} disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {mine.open ? "Continue the exam" : "Start the exam"}
        </Button>
      </Panel>
    </>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-xl flex-1 px-4 pb-16 pt-6">
      <div className="poster bg-lemon px-6 py-10 text-center font-medium leading-snug text-ink sm:px-10">
        <h1 className="font-display text-balance mb-4 text-5xl uppercase leading-[0.9] sm:text-6xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}

function Question({ exam, index, language, onAnswer }: { exam: RankedAttempt; index: number; language: Language; onAnswer: (choice: number) => void }) {
  const { settings } = useProgress();
  const q = exam.questions[index];
  const last = index + 1 === exam.questions.length;
  const [picked, setPicked] = useState<number | null>(null);
  const terms = q.kind === "reverse";

  const play = useCallback(
    (slow = false) =>
      speak(q.prompt, {
        locale: language.tts_locale,
        rate: slow ? Math.max(0.5, settings.speechRate - 0.35) : settings.speechRate,
        audioUrl: slow ? null : mediaUrl(q.audio_path),
      }),
    [q, language.tts_locale, settings.speechRate],
  );

  useEffect(() => {
    if (q.kind !== "listening") return stopSpeaking();
    const t = window.setTimeout(() => play(), 250);
    return () => window.clearTimeout(t);
  }, [q.kind, play]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      const i = "1234".includes(k) ? Number(k) - 1 : "abcd".indexOf(k);
      if (i >= 0 && i < q.options.length) setPicked(i);
      else if (e.key === "Enter" && picked !== null) {
        e.preventDefault();
        onAnswer(picked);
      } else if (k === "r" && q.kind === "listening") play();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, picked, onAnswer, play]);

  return (
    <>
      <div className="mx-auto w-full max-w-xl flex-1 animate-fade-up px-4 pb-36 pt-4">
        <h1 className="font-display text-center text-3xl uppercase leading-none text-ink sm:text-4xl">{ASK[q.kind]}</h1>
        <div className={cn("mt-5 grid min-h-44 place-items-center rounded-[2rem] p-6 text-center text-ink sm:min-h-52 sm:p-10", PAINT[q.kind])}>
          {q.kind === "meaning" && (
            <p lang={language.code} className="font-kr text-5xl font-black leading-tight sm:text-6xl">
              {q.prompt}
            </p>
          )}
          {q.kind === "reverse" && (
            <div>
              <p className="font-display text-balance text-4xl uppercase leading-[0.95] sm:text-5xl">{q.prompt}</p>
              {q.pos && <p className="mt-2 text-sm font-medium">{q.pos}</p>}
            </div>
          )}
          {q.kind === "listening" && (
            <div>
              <div className="flex items-center justify-center gap-3">
                <button type="button" onClick={() => play()} aria-label="Play audio" className="grid size-20 place-items-center rounded-full bg-ink text-cream transition hover:bg-slate-700 active:scale-95">
                  <Volume2 className="size-9" />
                </button>
                <button type="button" onClick={() => play(true)} aria-label="Play slowly" title="Play slowly" className="grid size-12 place-items-center rounded-full bg-cream transition hover:bg-card">
                  <Snail className="size-5" />
                </button>
              </div>
              {/* The voice may pick another reading than the question means, so the word is shown too. */}
              {mixedReading(q.prompt, language.code) && (
                <p lang={language.code} className="font-kr mt-4 text-4xl font-black leading-none">
                  {q.prompt}
                </p>
              )}
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium">
                <Headphones className="size-4" /> Listen, then choose the meaning
              </p>
            </div>
          )}
        </div>

        <div role="radiogroup" aria-label="Answers" className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {q.options.map((o, i) => (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={picked === i}
              onClick={() => setPicked(i)}
              className={cn(
                "flex min-h-20 items-center gap-3 rounded-3xl border-2 p-3.5 text-left transition",
                picked === i ? "border-ink bg-cream" : "border-transparent bg-card hover:border-ink/40",
              )}
            >
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold", picked === i ? "bg-ink text-cream" : "bg-lemon text-ink")}>{"ABCD"[i]}</span>
              <span lang={terms ? language.code : undefined} className={cn("min-w-0 font-semibold leading-snug text-ink", terms && "font-kr text-lg")}>
                {o}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-canvas via-canvas/95 to-transparent pb-[max(env(safe-area-inset-bottom),12px)] pt-6">
        <div className="mx-auto max-w-xl px-4">
          <button type="button" disabled={picked === null} onClick={() => picked !== null && onAnswer(picked)} className={buttonVariants({ variant: "dark", size: "xl", className: "w-full" })}>
            {picked === null ? "Choose an answer" : last ? "Finish the exam" : "Next"} {picked !== null && <ArrowRight className="size-4" />}
            {picked !== null && <Kbd className="ml-1 border-current/30 bg-transparent text-current">Enter</Kbd>}
          </button>
        </div>
      </div>
    </>
  );
}

function Results({ language, result, busy, error, onRetry }: { language: Language; result: RankedResult; busy: boolean; error: string | null; onRetry: () => void }) {
  const lang = language.code;
  const perfect = result.score === result.total;
  const missed = result.review.filter((r) => r.chosen !== r.answer);
  const Mascot = FRIENDS[lang]?.Art;
  return (
    <div className="mx-auto w-full max-w-xl flex-1 animate-fade-up px-4 pb-16 pt-6">
      <div className={cn("poster px-6 pb-8 pt-10 text-center text-ink", perfect ? "bg-leaf" : "bg-lemon")}>
        {perfect && Mascot && <Mascot className="mx-auto mb-4 w-28" />}
        <p className="font-display text-8xl leading-[0.85] tabular-nums sm:text-9xl">
          {result.score}
          <span className="text-4xl sm:text-5xl"> / {result.total}</span>
        </p>
        <h1 className="font-display mt-5 text-4xl uppercase leading-[0.95] sm:text-5xl">
          {perfect ? "Perfect run!" : result.gained > 0 ? `${pluralize(result.gained, "new point")}` : "No new points"}
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-balance font-medium leading-snug">
          {perfect
            ? result.gained > 0
              ? `${pluralize(result.gained, "new point")}. Exam ${result.number} is complete.`
              : `Exam ${result.number} was already complete.`
            : result.gained > 0
              ? `A retry asks all ${result.total} words again. A perfect run gives you ${result.total}.`
              : `Your best run is still ${result.best}. Retry all ${result.total} words to beat it.`}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3">
        <StatTile label="Points" value={result.points} />
        <StatTile label="Place" value={result.place ?? "–"} />
        <StatTile label="Tries" value={result.tries} />
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-pop-rose/40 px-4 py-3 text-sm font-medium text-ink">
          {error}
        </p>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {perfect ? (
          <Link href={`/${lang}/study`} className={buttonVariants({ variant: "dark", size: "lg" })}>
            Learn more words
          </Link>
        ) : (
          <Button variant="dark" size="lg" onClick={onRetry} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />} Retry all {result.total}
          </Button>
        )}
        <Link href={`/${lang}/leaderboard`} className={buttonVariants({ variant: "secondary", size: "lg" })}>
          <Trophy className="size-4" /> Leaderboard
        </Link>
        {missed.length > 0 && (
          <Link href={`/${lang}/study${scopeQuery({ ids: missed.map((m) => m.card_id) })}`} className={buttonVariants({ variant: "outline", size: "lg", className: "sm:col-span-2" })}>
            <Layers className="size-4" /> Study the {missed.length === 1 ? "word" : `${missed.length} words`} you missed
          </Link>
        )}
      </div>

      {missed.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-2xl uppercase leading-none text-ink">Words to work on</h2>
          <ul className="surface mt-3 divide-y divide-slate-100">
            {missed.map((m) => (
              <li key={m.card_id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p>
                    <span lang={lang} className="font-kr text-lg font-bold text-ink">
                      {m.term}
                    </span>
                    <span className="ml-2 text-sm text-slate-700">{m.meaning}</span>
                  </p>
                  {m.chosen !== null && (
                    <p className="mt-0.5 flex items-start gap-1 text-sm text-poppy">
                      <X className="mt-0.5 size-3.5 shrink-0" /> You chose {m.options[m.chosen]}
                    </p>
                  )}
                </div>
                <AudioButton text={m.term} audioUrl={mediaUrl(m.audio_path)} size="sm" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
