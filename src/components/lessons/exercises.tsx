"use client";

import { ArrowDown, Check, Headphones, Snail, Volume2, X } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { type BuildExercise, builtText, type ChoiceExercise, isRightOrder } from "@/lib/lessons/exercises";
import { useProgress } from "@/lib/progress/provider";
import { showsRomanization, spokenTerm, termSize } from "@/lib/study-text";
import { speak } from "@/lib/tts";
import type { Card } from "@/lib/types";
import { cn, shuffle } from "@/lib/utils";
import { plainText } from "@/lib/ruby";
import { Readable } from "../readable";
import { ScriptText } from "../script-text";
import { useLanguage } from "../language-context";
import { Button } from "../ui/button";

const PAINT = { meaning: "bg-pop-emerald", reverse: "bg-pop-sky", listening: "bg-candy", written: "bg-lemon", build: "bg-tangerine", fill: "bg-tangerine", sound: "bg-candy", mistake: "bg-pop-sky" };

const PROMPT = { meaning: "What does this mean?", listening: "What did you hear?", written: "Choose the right answer", fill: "Fill the gap", sound: "Which one did you hear?", mistake: "Which one is right?" };

/** Says text in the language being learned, at the learner's speed. */
export function useSay() {
  const { code, tts_locale } = useLanguage();
  const { settings } = useProgress();
  const rate = settings.speechRate;
  return useMemo(
    () => ({
      text: (text: string, onEnd?: () => void) => speak(text, { locale: tts_locale, rate, onEnd }),
      card: (card: Card, slow = false) =>
        speak(spokenTerm(card, code), { locale: tts_locale, rate: slow ? Math.max(0.5, rate - 0.35) : rate, audioUrl: slow ? null : card.audio_url }),
    }),
    [code, tts_locale, rate],
  );
}

function Prompt({ children }: { children: React.ReactNode }) {
  return <h1 className="text-balance text-center font-display text-3xl uppercase leading-none text-ink sm:text-4xl">{children}</h1>;
}

/** What was right and why, once answered. */
export function Feedback({ correct, children }: { correct: boolean; children?: React.ReactNode }) {
  return (
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("mt-4 rounded-2xl p-4 text-ink", correct ? "bg-pop-emerald/30" : "bg-pop-rose/30")}
    >
      <p className="text-sm font-bold">{correct ? "Correct! +2 XP" : "Not quite."}</p>
      {children && <div className="mt-1 text-sm leading-relaxed">{children}</div>}
    </motion.div>
  );
}

/** `active` is off while the learner looks back at an earlier step, so that number keys don't answer this one unseen. */
export function ChoiceStep({ exercise, active, onAnswer }: { exercise: ChoiceExercise; active: boolean; onAnswer: (correct: boolean) => void }) {
  const { code, name, has_romanization } = useLanguage();
  const { settings } = useProgress();
  const say = useSay();
  const { type, card, options, answer } = exercise;
  const [picked, setPicked] = useState<number | null>(null);
  const [spelled, setSpelled] = useState(false);
  const answered = picked !== null;
  const roman = has_romanization && showsRomanization(settings.romanization, true, answered);

  useEffect(() => {
    if (type !== "sound" && (type !== "listening" || !card)) return;
    const t = window.setTimeout(() => (card ? say.card(card) : say.text(exercise.text!)), 250);
    return () => window.clearTimeout(t);
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = useCallback(
    (i: number) => {
      if (picked !== null || i >= options.length) return;
      setPicked(i);
      if (settings.autoplayAudio) {
        if (card && type !== "listening") say.card(card);
        else if (type === "fill") say.text(exercise.text!.replace("__", options[answer].text));
        else if (type === "mistake") say.text(options[answer].text);
      }
      onAnswer(i === answer);
    },
    [picked, options, card, type, exercise.text, settings.autoplayAudio, say, onAnswer, answer],
  );

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = ["1", "2", "3", "4"].indexOf(e.key);
      if (i >= 0) choose(i);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, choose]);

  const optionIsTerm = type === "reverse" || type === "fill" || type === "sound" || type === "mistake";
  // Japanese and Chinese are written without spaces, also around the gap.
  const joined = code === "ja" || code === "zh";
  const gap = type === "fill" ? exercise.text!.split("__").map((s) => (joined ? s.trim() : s)) : null;
  return (
    <div>
      <Prompt>
        {type === "reverse" ? `How do you say this in ${name}?` : PROMPT[type]}
      </Prompt>
      <div className={cn("mt-5 rounded-[2rem] p-6 text-center text-ink sm:p-10", PAINT[type])}>
        {(type === "written" || type === "mistake") && <p className="font-kr text-balance text-xl font-bold leading-snug sm:text-2xl">{exercise.q}</p>}
        {gap && (
          <>
            <p lang={code} className="font-kr text-balance text-2xl font-black leading-relaxed sm:text-3xl">
              <ScriptText text={gap[0]} />
              <span className={cn("mx-0.5 inline-block min-w-14 border-b-4 border-ink px-1", answered && "rounded-t-lg bg-cream")}>{answered ? <ScriptText text={options[answer].text} /> : <>&nbsp;</>}</span>
              <ScriptText text={gap[1]} />
            </p>
            {roman && !answered && exercise.roman && <p className="mt-2 text-sm font-medium text-ink/80">{exercise.roman}</p>}
            <p className="mt-2 text-balance text-base font-semibold">{exercise.q}</p>
          </>
        )}
        {type === "sound" && (
          <>
            <button type="button" onClick={() => say.text(exercise.text!)} aria-label="Play audio" className="mx-auto grid size-20 place-items-center rounded-full bg-ink text-cream transition hover:bg-slate-700 active:scale-95">
              <Volume2 className="size-9" />
            </button>
            {!answered &&
              (spelled ? (
                <p className="mt-3 text-2xl font-bold">{options[answer].after}</p>
              ) : (
                <button type="button" onClick={() => setSpelled(true)} className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold underline decoration-ink/30 underline-offset-4">
                  <Headphones className="size-4" /> Can&apos;t listen now? Show the sound
                </button>
              ))}
          </>
        )}
        {type === "reverse" && (
          // A long word like "neighborhood" has to fit a phone.
          <p className={cn("font-display text-balance break-words uppercase leading-[0.95] sm:text-6xl", card!.meaning.split(" ").some((w) => w.length > 11) ? "text-4xl" : "text-5xl")}>{card!.meaning}</p>
        )}
        {type === "listening" && (
          <div className="mb-3 flex items-center justify-center gap-3">
            <button type="button" onClick={() => say.card(card!)} aria-label="Play audio" className="grid size-20 place-items-center rounded-full bg-ink text-cream transition hover:bg-slate-700 active:scale-95">
              <Volume2 className="size-9" />
            </button>
            <button type="button" onClick={() => say.card(card!, true)} aria-label="Play slowly" title="Play slowly" className="grid size-12 place-items-center rounded-full bg-cream transition hover:bg-card">
              <Snail className="size-5" />
            </button>
          </div>
        )}
        {(type === "meaning" || (type === "listening" && (answered || spelled))) && (
          <>
            <p lang={code} className={cn("font-kr font-black leading-tight", termSize(card!.term, code))}>{card!.term}</p>
            {roman && card!.romanization && <p className="mt-2 text-sm font-medium text-ink/80">{card!.romanization}</p>}
          </>
        )}
        {type === "listening" && !answered && !spelled && (
          <button type="button" onClick={() => setSpelled(true)} className="mt-1 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold underline decoration-ink/30 underline-offset-4">
            <Headphones className="size-4" /> Can&apos;t listen now? Show the word
          </button>
        )}
      </div>
      <p className="mt-5 flex items-center justify-center gap-1 text-sm font-bold text-ink">
        Tap your answer <ArrowDown className="size-3.5" />
      </p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {options.map((o, i) => {
          const right = answered && i === answer;
          const wrong = answered && i === picked && i !== answer;
          return (
            <button
              key={i}
              type="button"
              disabled={answered}
              onClick={() => choose(i)}
              className={cn(
                "flex min-h-16 items-center gap-3 rounded-3xl border-2 bg-card p-3.5 text-left transition",
                !answered && "border-transparent hover:-rotate-1 hover:border-ink",
                right && "border-leaf bg-pop-emerald/25",
                wrong && "animate-shake border-tomato bg-pop-rose/25",
                answered && !right && !wrong && "border-transparent opacity-60",
              )}
            >
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold text-ink", right ? "bg-leaf" : wrong ? "bg-pop-rose" : "bg-lemon")}>
                {right ? <Check className="size-4" /> : wrong ? <X className="size-4" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span lang={optionIsTerm ? code : undefined} className={cn("font-kr block font-semibold leading-snug text-ink", optionIsTerm && "text-lg")}><ScriptText text={o.text} /></span>
                {optionIsTerm && roman && o.roman && <span className="block text-sm text-slate-600">{o.roman}</span>}
                {answered && o.after && <span lang={optionIsTerm ? undefined : code} className="font-kr mt-0.5 block text-xs text-slate-500">{o.after}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {answered && (
        <Feedback correct={picked === answer}>
          {exercise.why ? (
            <p className="font-kr">{exercise.why}</p>
          ) : (
            card && (
              <p>
                <b lang={code} className="font-kr">{card.term}</b> means “{card.meaning}”.
                {picked !== answer && card.mnemonic && <span className="mt-1 block text-slate-600">💡 <Readable text={card.mnemonic} /></span>}
              </p>
            )
          )}
        </Feedback>
      )}
    </div>
  );
}

/** Tap tiles to put a sentence together; tap a placed tile to take it back. */
export function BuildStep({ exercise, onAnswer }: { exercise: BuildExercise; onAnswer: (correct: boolean) => void }) {
  const { code, has_romanization } = useLanguage();
  const { settings } = useProgress();
  const say = useSay();
  const { build, order } = exercise;
  const [placed, setPlaced] = useState<number[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const answered = result !== null;
  const roman = has_romanization && showsRomanization(settings.romanization, true, answered);
  const made = (picked: number[]) => builtText(build, picked.map((i) => build.tiles[i]), code);
  const sentence = builtText(build, build.tiles, code);

  const check = () => {
    const right = isRightOrder(build, placed);
    setResult(right);
    if (settings.autoplayAudio) say.text(build.say ?? (right ? made(placed) : sentence));
    onAnswer(right);
  };

  const tile = (i: number, onClick: () => void, label: string) => (
    <button
      key={i}
      type="button"
      disabled={answered}
      onClick={onClick}
      aria-label={`${label} ${plainText(build.tiles[i])}`}
      className="animate-pop rounded-2xl border-2 border-ink/10 bg-card px-4 py-2 text-center text-ink transition enabled:hover:border-ink enabled:active:scale-95"
    >
      <span lang={code} className="font-kr block text-xl font-bold leading-snug"><ScriptText text={build.tiles[i]} /></span>
      {roman && build.roman && <span className="block text-xs text-slate-600">{build.roman[i]}</span>}
    </button>
  );

  return (
    <div>
      <Prompt>{build.spell ? "Build the word" : "Build the sentence"}</Prompt>
      <div className={cn("mt-5 rounded-[2rem] p-6 text-center text-ink", PAINT.build)}>
        <p className="text-balance text-2xl font-bold leading-snug">{build.en}</p>
        {build.spell && <p lang={code} aria-live="polite" className="font-kr mt-2 min-h-16 text-5xl font-black leading-tight">{made(placed)}</p>}
      </div>
      <div
        className={cn(
          "mt-4 flex min-h-24 flex-wrap items-center gap-2 rounded-3xl border-2 border-dashed p-3",
          !answered && "border-ink/20",
          answered && (result ? "border-solid border-leaf bg-pop-emerald/25" : "animate-shake border-solid border-tomato bg-pop-rose/25"),
        )}
      >
        {placed.length ? placed.map((i) => tile(i, () => setPlaced((p) => p.filter((x) => x !== i)), "Take back")) : <p className="w-full text-center text-sm font-semibold text-slate-500">Tap the {build.spell ? "letters" : "words"} in the right order</p>}
      </div>
      <div className="mt-4 flex min-h-16 flex-wrap justify-center gap-2">{order.filter((i) => !placed.includes(i)).map((i) => tile(i, () => setPlaced((p) => [...p, i]), "Add"))}</div>
      {!answered && (
        <Button size="lg" variant="dark" className="mt-4 w-full" disabled={placed.length < build.tiles.length} onClick={check}>
          Check my {build.spell ? "word" : "sentence"}
        </Button>
      )}
      {answered && (
        <Feedback correct={result}>
          <p>
            {!result && (build.spell ? "It is spelled: " : "The right order is: ")}
            <b lang={code} className="font-kr"><ScriptText text={result ? made(placed) : sentence} /></b>
            {build.say && <span lang={code} className="font-kr">, {build.say}</span>}
            {build.spell && !result && <span lang={code} className="font-kr"> ({build.tiles.join(" + ")})</span>}
          </p>
        </Feedback>
      )}
    </div>
  );
}

/** Pair each word with its meaning. Wrong pairs only shake, so nobody gets stuck. */
export function MatchStep({ cards, onRight, onDone }: { cards: Card[]; onRight: (card: Card) => void; onDone: () => void }) {
  const { code, has_romanization } = useLanguage();
  const { settings } = useProgress();
  const say = useSay();
  const [meanings] = useState(() => shuffle(cards));
  const [word, setWord] = useState<string | null>(null);
  const [meaning, setMeaning] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [missed, setMissed] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const roman = has_romanization && settings.romanization === "always";

  const pair = (w: string | null, m: string | null) => {
    if (!w || !m) {
      setWord(w);
      setMeaning(m);
      return;
    }
    setWord(null);
    setMeaning(null);
    if (w !== m) {
      setMissed((x) => [...x, w, m]);
      setWrong(`${w} ${m}`);
      window.setTimeout(() => setWrong(null), 450);
      return;
    }
    if (!missed.includes(w)) onRight(cards.find((c) => c.id === w)!);
    const now = [...done, w];
    setDone(now);
    if (now.length === cards.length) onDone();
  };

  const look = (id: string, selected: boolean) =>
    cn(
      "flex min-h-16 w-full flex-col items-center justify-center rounded-3xl border-2 bg-card px-3 py-2 text-center text-ink transition",
      done.includes(id) ? "border-leaf bg-pop-emerald/25 opacity-70" : selected ? "border-ink bg-lemon" : "border-transparent hover:border-ink/40",
      wrong?.split(" ").includes(id) && "animate-shake border-tomato bg-pop-rose/25",
    );

  return (
    <div>
      <Prompt>Match the pairs</Prompt>
      <p className="mt-2 text-center text-sm font-semibold text-slate-600">Tap a word, then its meaning.</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="grid gap-3">
          {cards.map((c) => (
            <button
              key={c.id}
              type="button"
              disabled={done.includes(c.id)}
              aria-pressed={word === c.id}
              className={look(c.id, word === c.id)}
              onClick={() => {
                if (settings.autoplayAudio) say.card(c);
                pair(c.id, meaning);
              }}
            >
              <span lang={code} className="font-kr text-lg font-bold leading-snug">{c.term}</span>
              {roman && c.romanization && <span className="text-xs text-slate-600">{c.romanization}</span>}
            </button>
          ))}
        </div>
        <div className="grid gap-3">
          {meanings.map((c) => (
            <button key={c.id} type="button" disabled={done.includes(c.id)} aria-pressed={meaning === c.id} className={look(c.id, meaning === c.id)} onClick={() => pair(word, c.id)}>
              <span className="text-sm font-semibold leading-snug">{c.meaning}</span>
            </button>
          ))}
        </div>
      </div>
      {done.length === cards.length && <p role="status" className="mt-5 rounded-2xl bg-pop-emerald/30 p-4 text-center text-sm font-bold text-ink">All matched!</p>}
    </div>
  );
}
