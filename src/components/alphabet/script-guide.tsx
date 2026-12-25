"use client";

import { Check, Lightbulb, RotateCcw, Volume2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { speak } from "@/lib/tts";
import type { ScriptCharacter } from "@/lib/types";
import { cn, dayKey, sample, shuffle } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { useLanguage } from "../language-context";
import { Button } from "../ui/button";
import { SCRIPT_GUIDES, type ScriptGuideText } from "./guides";
import { SyllableBuilder } from "./syllable-builder";

export function ScriptGuide({ characters }: { characters: ScriptCharacter[] }) {
  const language = useLanguage();
  const guide = SCRIPT_GUIDES[language.code];
  const { settings } = useProgress();
  const [group, setGroup] = useState(guide.groups[0].kind);
  const [selected, setSelected] = useState<ScriptCharacter | null>(characters[0] ?? null);

  const list = characters.filter((c) => c.kind === group);
  const current = guide.groups.find((g) => g.kind === group);
  const kana = current?.layout === "kana";
  const say = (text: string) => speak(text, { locale: language.tts_locale, rate: Math.max(0.6, settings.speechRate - 0.1) });

  return (
    <div className="space-y-10">
      <Intro guide={guide} lang={language.code} />

      <section>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display uppercase text-ink text-3xl leading-none sm:text-4xl">{guide.heading}</h2>
            <p className="text-sm text-slate-500">{current?.blurb}</p>
          </div>
          <div className="flex gap-1 overflow-x-auto rounded-full bg-slate-100 p-1 scrollbar-none">
            {guide.groups.map((g) => (
              <button
                key={g.kind}
                type="button"
                onClick={() => {
                  setGroup(g.kind);
                  setSelected(characters.find((c) => c.kind === g.kind) ?? null);
                }}
                className={cn(
                  "h-10 shrink-0 rounded-full px-4 text-sm font-bold transition",
                  group === g.kind ? "bg-ink text-cream" : "text-slate-600 hover:text-ink",
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className={cn("grid content-start gap-2", kana ? "grid-cols-5" : "grid-cols-4 sm:grid-cols-5 md:grid-cols-7")}>
            {list.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelected(c);
                  say(c.sample_syllable ?? c.char);
                }}
                // や, ゆ, よ and わ, を leave gaps, so that every column keeps its vowel.
                style={kana ? { gridColumnStart: Math.max(0, "aiueo".indexOf(c.romanization?.slice(-1) ?? "a")) + 1 } : undefined}
                className={cn(
                  "group flex min-w-0 aspect-square flex-col items-center justify-center rounded-3xl transition hover:-rotate-3",
                  selected?.id === c.id ? "-rotate-3 bg-lemon" : "bg-card",
                )}
              >
                <span lang={language.code} className={cn("font-kr font-bold text-ink", c.char.length > 3 ? "text-xl sm:text-2xl" : c.char.length > 1 ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl")}>
                  {c.char}
                </span>
                {c.romanization !== c.char && <span className="mt-1 max-w-full truncate px-1 text-xs font-semibold text-slate-600">{c.romanization}</span>}
              </button>
            ))}
          </div>

          {selected && (
            <div className="surface h-fit p-6 lg:sticky lg:top-24">
              <div className="flex items-start justify-between">
                <span lang={language.code} className="font-kr text-7xl font-black leading-none text-brand-600">{selected.char}</span>
                <button
                  type="button"
                  onClick={() => say(selected.sample_syllable ?? selected.char)}
                  className="grid size-12 place-items-center rounded-full bg-candy text-ink hover:brightness-95"
                  aria-label="Play sound"
                >
                  <Volume2 className="size-5" />
                </button>
              </div>
              <p className="mt-3 text-lg font-bold text-ink">
                {selected.romanization}
                {selected.name && <span lang={language.code} className="font-kr ml-2 text-base font-medium text-slate-400">{selected.name}</span>}
              </p>
              {selected.ipa && <p className="font-serif text-sm italic text-slate-400">/{selected.ipa}/</p>}
              {selected.sound_hint && <p className="mt-3 text-sm leading-relaxed text-slate-600">{selected.sound_hint}</p>}
              {selected.mnemonic && (
                <p className="mt-3 flex gap-2 rounded-2xl bg-lemon/50 p-3 text-sm text-ink">
                  <Lightbulb className="mt-0.5 size-4 shrink-0" /> {selected.mnemonic}
                </p>
              )}
              {selected.example_term && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                  <div className="flex-1">
                    <p lang={language.code} className="font-kr text-xl font-bold text-ink">{selected.example_term}</p>
                    <p className="text-xs text-slate-500">
                      {[selected.example_romanization, selected.example_meaning].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <AudioButton text={selected.example_term} size="sm" />
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {language.code === "ko" && <SyllableBuilder />}
      <LetterQuiz characters={characters} text={guide.quiz} />
    </div>
  );
}

function Intro({ guide, lang }: { guide: ScriptGuideText; lang: string }) {
  return (
    <section className="poster bg-candy p-6 sm:p-10">
      <div className="relative">
        <p lang={lang} className="font-display text-2xl leading-none">{guide.native}</p>
        <h1 className="mt-1 font-display uppercase text-ink text-5xl leading-[0.9] sm:text-6xl">{guide.title}</h1>
        <p className="mt-4 max-w-2xl text-lg font-medium leading-snug">{guide.intro}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {guide.steps.map((s, i) => (
            <div key={s.title} className={cn("rounded-[1.5rem] p-5", ["-rotate-1 bg-lemon", "rotate-1 bg-cream", "-rotate-1 bg-pop-sky"][i])}>
              <p className="font-display text-2xl uppercase leading-none">{s.title}</p>
              <p className="mt-2 text-sm font-medium leading-snug">{s.body}</p>
              <p lang={lang} className="font-kr mt-4 text-2xl font-black">{s.demo}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

interface LQ {
  char: ScriptCharacter;
  options: string[];
  answer: string;
}

function LetterQuiz({ characters, text }: { characters: ScriptCharacter[]; text: ScriptGuideText["quiz"] }) {
  const { store } = useProgress();
  const language = useLanguage();
  const [questions, setQuestions] = useState<LQ[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  // A letter that spells its own sound ("mā") would give the answer away.
  const usable = useMemo(() => characters.filter((c) => c.romanization && c.romanization !== c.char), [characters]);

  const startQuiz = () => {
    const qs = sample(usable, 10).map((c) => {
      const others = usable.filter((o) => o.romanization !== c.romanization);
      const group = text.sameGroup ? others.filter((o) => o.kind === c.kind) : others;
      const sounds = [...new Set(group.map((o) => o.romanization!))];
      const wrong = sample(sounds.length >= 3 ? sounds : [...new Set(others.map((o) => o.romanization!))], 3);
      return { char: c, answer: c.romanization!, options: shuffle([c.romanization!, ...wrong]) };
    });
    setQuestions(qs);
    setI(0);
    setPicked(null);
    setScore(0);
  };

  const q = questions?.[i];
  const finished = questions && i >= questions.length;

  return (
    <section className="surface p-6 sm:p-8">
      <h2 className="font-display uppercase text-ink text-3xl leading-none sm:text-4xl">Test yourself</h2>
      <p className="mt-1 text-sm text-slate-500">{text.intro}</p>
      {!questions ? (
        <Button className="mt-5" onClick={startQuiz} disabled={usable.length < 4}>
          {text.button}
        </Button>
      ) : finished ? (
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <p className="text-2xl font-extrabold text-ink">
            {score}/{questions.length}
          </p>
          <p className="text-sm text-slate-500">{score >= 9 ? text.perfect : "Review the tricky ones above and try again."}</p>
          <Button variant="outline" onClick={startQuiz}>
            <RotateCcw className="size-4" /> Again
          </Button>
        </div>
      ) : (
        q && (
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="grid size-32 shrink-0 place-items-center rounded-3xl bg-lemon">
              <span lang={language.code} className={cn("font-kr font-black text-ink", q.char.char.length > 2 ? "text-4xl" : "text-6xl")}>{q.char.char}</span>
            </div>
            <div className="flex-1">
              <p className="mb-2 text-xs font-semibold text-slate-400">
                {i + 1} / {questions.length}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {q.options.map((o) => {
                  const isAns = o === q.answer;
                  const isPicked = o === picked;
                  return (
                    <button
                      key={o}
                      type="button"
                      disabled={!!picked}
                      onClick={() => {
                        setPicked(o);
                        const ok = o === q.answer;
                        if (ok) setScore((s) => s + 1);
                        speak(q.char.sample_syllable ?? q.char.char, { locale: language.tts_locale });
                        store.bumpActivity(language.code, dayKey(new Date()), { quiz_answers: 1, quiz_correct: ok ? 1 : 0, xp: ok ? 1 : 0 }).catch(() => {});
                        window.setTimeout(() => {
                          setPicked(null);
                          setI((n) => n + 1);
                        }, 900);
                      }}
                      className={cn(
                        "flex min-h-12 items-center justify-center gap-1.5 rounded-full border-2 px-3 text-sm font-bold text-ink transition",
                        !picked && "border-slate-200 hover:border-brand-300",
                        picked && isAns && "border-leaf bg-pop-emerald/30",
                        picked && isPicked && !isAns && "animate-shake border-tomato bg-pop-rose/30",
                        picked && !isAns && !isPicked && "border-slate-100 opacity-50",
                      )}
                    >
                      {picked && isAns && <Check className="size-4" />}
                      {picked && isPicked && !isAns && <X className="size-4" />}
                      {o}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )
      )}
    </section>
  );
}
