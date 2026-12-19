"use client";

import { Blocks, Check, Lightbulb, RotateCcw, Shuffle, Volume2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { compose, decompose, FINALS, INITIALS, MEDIALS, romanizeSyllable } from "@/lib/hangul";
import { useProgress } from "@/lib/progress/provider";
import { speak } from "@/lib/tts";
import type { ScriptCharacter } from "@/lib/types";
import { cn, dayKey, sample, shuffle } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { useLanguage } from "../language-context";
import { Button } from "../ui/button";

const GROUPS: { kind: string; label: string; blurb: string }[] = [
  { kind: "consonant", label: "Consonants", blurb: "14 basic consonants. Their shapes mimic the mouth, tongue or throat making the sound." },
  { kind: "double_consonant", label: "Double", blurb: "5 tense consonants — said with a tight throat and no puff of air." },
  { kind: "vowel", label: "Vowels", blurb: "10 basic vowels built from a dot (sky), a flat line (earth) and a vertical line (person)." },
  { kind: "compound_vowel", label: "Combined", blurb: "11 vowels made by joining basic ones — ㅗ + ㅏ = ㅘ (wa)." },
];

export function HangulGuide({ characters }: { characters: ScriptCharacter[] }) {
  const language = useLanguage();
  const { settings } = useProgress();
  const [group, setGroup] = useState(GROUPS[0].kind);
  const [selected, setSelected] = useState<ScriptCharacter | null>(characters[0] ?? null);

  const list = characters.filter((c) => c.kind === group);
  const say = (text: string) => speak(text, { locale: language.tts_locale, rate: Math.max(0.6, settings.speechRate - 0.1) });

  return (
    <div className="space-y-10">
      {language.code === "ko" && <Intro />}

      <section>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-ink">The letters</h2>
            <p className="text-sm text-slate-500">{GROUPS.find((g) => g.kind === group)?.blurb}</p>
          </div>
          <div className="flex gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1 scrollbar-none">
            {GROUPS.map((g) => (
              <button
                key={g.kind}
                type="button"
                onClick={() => {
                  setGroup(g.kind);
                  setSelected(characters.find((c) => c.kind === g.kind) ?? null);
                }}
                className={cn(
                  "h-9 shrink-0 rounded-xl px-3 text-sm font-semibold transition",
                  group === g.kind ? "bg-white text-ink shadow-soft" : "text-slate-500 hover:text-slate-800",
                )}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-7">
            {list.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelected(c);
                  say(c.sample_syllable ?? c.char);
                }}
                className={cn(
                  "group flex aspect-square flex-col items-center justify-center rounded-2xl border-2 bg-white transition hover:-translate-y-0.5",
                  selected?.id === c.id ? "border-brand-400 shadow-lift" : "border-slate-200/80 shadow-soft hover:border-slate-300",
                )}
              >
                <span className="font-kr text-3xl font-bold text-ink sm:text-4xl">{c.char}</span>
                <span className="mt-1 text-[11px] font-semibold text-slate-400">{c.romanization}</span>
              </button>
            ))}
          </div>

          {selected && (
            <div className="surface h-fit p-6 lg:sticky lg:top-24">
              <div className="flex items-start justify-between">
                <span className="font-kr text-7xl font-black leading-none text-brand-600">{selected.char}</span>
                <button
                  type="button"
                  onClick={() => say(selected.sample_syllable ?? selected.char)}
                  className="grid size-12 place-items-center rounded-2xl bg-pink-50 text-pink-600 ring-1 ring-pink-200 hover:bg-pink-100"
                  aria-label="Play sound"
                >
                  <Volume2 className="size-5" />
                </button>
              </div>
              <p className="mt-3 text-lg font-bold text-ink">
                {selected.romanization}
                {selected.name && <span className="font-kr ml-2 text-base font-medium text-slate-400">{selected.name}</span>}
              </p>
              {selected.ipa && <p className="font-serif text-sm italic text-slate-400">/{selected.ipa}/</p>}
              {selected.sound_hint && <p className="mt-3 text-sm leading-relaxed text-slate-600">{selected.sound_hint}</p>}
              {selected.mnemonic && (
                <p className="mt-3 flex gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">
                  <Lightbulb className="mt-0.5 size-4 shrink-0" /> {selected.mnemonic}
                </p>
              )}
              {selected.example_term && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                  <div className="flex-1">
                    <p className="font-kr text-xl font-bold text-ink">{selected.example_term}</p>
                    <p className="text-xs text-slate-500">
                      {selected.example_romanization} · {selected.example_meaning}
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
      <LetterQuiz characters={characters} />
    </div>
  );
}

function Intro() {
  const steps = [
    { title: "24 letters", body: "14 consonants and 10 vowels — designed in 1443 to be learned in days, not years.", demo: "ㄱ ㄴ ㅏ ㅗ" },
    { title: "Stacked in blocks", body: "Each syllable is a block: consonant + vowel, plus an optional final consonant underneath.", demo: "ㅎ+ㅏ+ㄴ = 한" },
    { title: "Silent ㅇ", body: "A syllable can't start with a vowel, so a silent ㅇ fills the spot. At the end ㅇ sounds like “ng”.", demo: "아 · 강" },
  ];
  return (
    <section className="surface relative overflow-hidden p-6 sm:p-8">
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_left,black,transparent_60%)]" />
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-wider text-fuchsia-600">Hangul · 한글</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Read Korean in an afternoon</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-500">
          Hangul is one of the most logical writing systems in the world. Learn it first — every word after becomes easier to remember
          because you can see how it sounds.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-2xl bg-white/80 p-4 ring-1 ring-slate-200/70 backdrop-blur">
              <span className="grid size-7 place-items-center rounded-full bg-fuchsia-100 text-xs font-bold text-fuchsia-700">{i + 1}</span>
              <p className="mt-2 font-bold text-ink">{s.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{s.body}</p>
              <p className="font-kr mt-3 text-xl font-bold text-brand-600">{s.demo}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Picker({
  label,
  items,
  value,
  onChange,
  color: tone,
}: {
  label: string;
  items: string[];
  value: string;
  onChange: (v: string) => void;
  color: string;
}) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <div className="flex flex-wrap gap-1">
        {items.map((it) => (
          <button
            key={it || "none"}
            type="button"
            aria-pressed={value === it}
            onClick={() => onChange(it)}
            className={cn(
              "font-kr grid h-9 min-w-9 place-items-center rounded-lg px-1.5 text-base font-bold transition",
              value === it ? `${tone} text-white shadow-soft` : "bg-slate-100 text-slate-600 hover:bg-slate-200",
            )}
          >
            {it || <span className="font-sans text-[10px]">none</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

function SyllableBuilder() {
  const language = useLanguage();
  const { settings } = useProgress();
  const [initial, setInitial] = useState("ㅎ");
  const [medial, setMedial] = useState("ㅏ");
  const [final, setFinal] = useState("ㄴ");
  const syllable = compose(initial, medial, final) ?? "";
  const parts = decompose(syllable);
  const vertical = ["ㅗ", "ㅛ", "ㅜ", "ㅠ", "ㅡ"].includes(medial);

  return (
    <section className="surface p-6 sm:p-8">
      <div className="flex items-center gap-2">
        <Blocks className="size-5 text-brand-600" />
        <h2 className="text-xl font-bold text-ink">Syllable builder</h2>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Combine letters into a block. {vertical ? "Horizontal vowels (ㅗ ㅜ ㅡ…) sit under the consonant." : "Vertical vowels (ㅏ ㅓ ㅣ…) sit to the right of the consonant."}
      </p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-brand-50 to-fuchsia-50 p-6">
          <span className="font-kr text-[7rem] font-black leading-none text-ink">{syllable}</span>
          <p className="mt-2 text-lg font-bold text-brand-700">{parts ? romanizeSyllable(parts) : ""}</p>
          <p className="font-kr mt-1 text-sm">
            <span className="text-brand-600">{initial}</span> + <span className="text-pink-600">{medial}</span>
            {final && (
              <>
                {" "}
                + <span className="text-sky-600">{final}</span>
              </>
            )}
          </p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => speak(syllable, { locale: language.tts_locale, rate: settings.speechRate })}>
              <Volume2 className="size-3.5" /> Listen
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setInitial(sample(INITIALS, 1)[0]);
                setMedial(sample(MEDIALS, 1)[0]);
                setFinal(Math.random() < 0.5 ? "" : sample(FINALS.filter(Boolean).slice(0, 16), 1)[0]);
              }}
            >
              <Shuffle className="size-3.5" /> Random
            </Button>
          </div>
        </div>
        <div className="space-y-4">
          <Picker label="1 · First consonant" items={INITIALS} value={initial} onChange={setInitial} color="bg-brand-600" />
          <Picker label="2 · Vowel" items={MEDIALS} value={medial} onChange={setMedial} color="bg-pink-500" />
          <Picker label="3 · Final consonant (batchim)" items={FINALS} value={final} onChange={setFinal} color="bg-sky-500" />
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

function LetterQuiz({ characters }: { characters: ScriptCharacter[] }) {
  const { store } = useProgress();
  const language = useLanguage();
  const [questions, setQuestions] = useState<LQ[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const usable = useMemo(() => characters.filter((c) => c.romanization), [characters]);

  const startQuiz = () => {
    const qs = sample(usable, 10).map((c) => {
      const wrong = sample(
        [...new Set(usable.filter((o) => o.romanization !== c.romanization).map((o) => o.romanization!))],
        3,
      );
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
      <h2 className="text-xl font-bold text-ink">Test yourself</h2>
      <p className="mt-1 text-sm text-slate-500">10 quick letters. Say the sound out loud before you choose.</p>
      {!questions ? (
        <Button className="mt-5" onClick={startQuiz} disabled={usable.length < 4}>
          Start letter quiz
        </Button>
      ) : finished ? (
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <p className="text-2xl font-extrabold text-ink">
            {score}/{questions.length}
          </p>
          <p className="text-sm text-slate-500">{score >= 9 ? "You can read Hangul! 🎉" : "Review the tricky ones above and try again."}</p>
          <Button variant="outline" onClick={startQuiz}>
            <RotateCcw className="size-4" /> Again
          </Button>
        </div>
      ) : (
        q && (
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="grid size-32 shrink-0 place-items-center rounded-3xl bg-slate-50 ring-1 ring-slate-200">
              <span className="font-kr text-6xl font-black text-ink">{q.char.char}</span>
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
                        "flex h-12 items-center justify-center gap-1.5 rounded-xl border-2 text-sm font-bold transition",
                        !picked && "border-slate-200 hover:border-brand-300",
                        picked && isAns && "border-emerald-400 bg-emerald-50 text-emerald-700",
                        picked && isPicked && !isAns && "animate-shake border-rose-400 bg-rose-50 text-rose-700",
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
