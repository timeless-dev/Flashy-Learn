"use client";

import { Eye, EyeOff, Lightbulb, Volume2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { Lesson, LessonExample } from "@/lib/lessons/types";
import { useProgress } from "@/lib/progress/provider";
import { showsRomanization, termSize } from "@/lib/study-text";
import type { Card } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Readable } from "../readable";
import { AudioButton } from "../audio-button";
import { ExampleSentence, PronunciationLine, TermBreakdown } from "../card-bits";
import { useLanguage } from "../language-context";
import { useSay } from "./exercises";

/** Meeting a new word: hear it, see it in a sentence. */
export function WordStep({ card, label }: { card: Card; label: string }) {
  const { code, has_romanization } = useLanguage();
  const { settings } = useProgress();
  const say = useSay();
  const roman = !has_romanization || settings.romanization !== "never";

  useEffect(() => {
    if (!settings.autoplayAudio) return;
    const t = window.setTimeout(() => say.card(card), 300);
    return () => window.clearTimeout(t);
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <p className="text-center text-sm font-bold text-slate-600">{label}</p>
      <div className="mt-3 rounded-[2rem] bg-card p-6 text-center sm:p-8">
        <h1 lang={code} className={cn("font-kr font-black leading-tight text-ink", termSize(card.term, code))}>{card.term}</h1>
        <div className="mt-2">
          <PronunciationLine card={card} show={roman} />
        </div>
        <p className="mt-3 text-balance text-2xl font-bold leading-snug text-ink">{card.meaning}</p>
        <div className="mt-5 flex justify-center">
          <WordAudio card={card} />
        </div>
        <TermBreakdown term={card.term} reading={card.pronunciation} romanization={card.romanization} className="mt-5 [&>div]:justify-center" />
        <div className="mt-5">
          <ExampleSentence card={card} showRomanization={roman} />
        </div>
        {(card.notes || card.mnemonic) && (
          <div className="mt-3 rounded-2xl bg-lemon/40 p-3.5 text-left text-sm leading-relaxed text-ink">
            {card.mnemonic && <p>💡 <Readable text={card.mnemonic} /></p>}
            {card.notes && <p className={cn("font-kr", card.mnemonic && "mt-1.5")}><Readable text={card.notes} /></p>}
          </div>
        )}
      </div>
    </div>
  );
}

function WordAudio({ card }: { card: Card }) {
  const say = useSay();
  return (
    <button type="button" onClick={() => say.card(card)} className="inline-flex h-12 items-center gap-2 rounded-full bg-candy px-6 text-[15px] font-bold text-ink transition hover:brightness-95 active:scale-95">
      <Volume2 className="size-5" /> Listen and say it
    </button>
  );
}

function Line({ line, roman, open, onToggle }: { line: LessonExample; roman: boolean; open?: boolean; onToggle?: () => void }) {
  const { code } = useLanguage();
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p lang={code} className="font-kr text-lg font-bold leading-snug text-ink">{line.text}</p>
        {roman && line.roman && <p className="mt-0.5 text-sm italic text-slate-600">{line.roman}</p>}
        {onToggle && !open ? (
          <button type="button" onClick={onToggle} className="-mb-1 inline-flex min-h-8 items-center text-sm font-semibold text-slate-600 underline decoration-slate-300 underline-offset-4">
            Show meaning
          </button>
        ) : (
          <p className="mt-0.5 text-sm text-slate-700">{line.translation}</p>
        )}
      </div>
      <AudioButton text={line.text} />
    </div>
  );
}

export function GrammarStep({ grammar }: { grammar: Lesson["grammar"] }) {
  const { has_romanization } = useLanguage();
  const { settings } = useProgress();
  const roman = has_romanization && settings.romanization !== "never";
  return (
    <div>
      <p className="text-center text-sm font-bold text-slate-600">How it works</p>
      <h1 className="mt-2 text-balance text-center font-display text-4xl uppercase leading-[0.95] text-ink sm:text-5xl">{grammar.title}</h1>
      <p className="font-kr mt-5 rounded-3xl bg-lemon p-4 text-center text-lg font-bold leading-snug text-ink">{grammar.pattern}</p>
      <div className="font-kr mt-5 space-y-3 text-base leading-relaxed text-slate-700">
        {grammar.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <ul className="mt-5 grid gap-2.5">
        {grammar.examples.map((e) => (
          <li key={e.text} className="rounded-3xl bg-card p-4">
            <Line line={e} roman={roman} />
          </li>
        ))}
      </ul>
      <p className="font-kr mt-4 flex gap-2.5 rounded-2xl bg-pop-sky/40 p-4 text-sm font-medium leading-relaxed text-ink">
        <Lightbulb className="mt-0.5 size-4 shrink-0" /> {grammar.tip}
      </p>
    </div>
  );
}

/** A conversation that appears line by line, each one spoken. Meanings stay hidden until asked for. */
export function DialogueStep({ dialogue, shown }: { dialogue: Lesson["dialogue"]; shown: number }) {
  const { has_romanization } = useLanguage();
  const { settings } = useProgress();
  const say = useSay();
  const [open, setOpen] = useState<number[]>([]);
  const roman = has_romanization && showsRomanization(settings.romanization, true, true);
  const all = dialogue.lines.every((_, i) => open.includes(i));
  const first = dialogue.lines[0].who;

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (settings.autoplayAudio) say.text(dialogue.lines[shown - 1].text);
      if (shown > 1) window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    }, 200);
    return () => window.clearTimeout(t);
    // Only when a line appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  return (
    <div>
      <h1 className="text-center font-display text-4xl uppercase leading-none text-ink sm:text-5xl">Conversation</h1>
      <p className="mt-3 text-balance text-center text-base font-medium text-slate-700">{dialogue.scene}</p>
      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={() => setOpen(all ? [] : dialogue.lines.map((_, i) => i))}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink/15 bg-card px-4 text-sm font-bold text-ink hover:border-ink"
        >
          {all ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {all ? "Hide meanings" : "Show meanings"}
        </button>
      </div>
      <ul className="mt-4 grid gap-3" aria-live="polite">
        {dialogue.lines.slice(0, shown).map((l, i) => (
          <li key={i} className={cn("w-[88%] animate-fade-up rounded-3xl p-4", l.who === first ? "bg-card" : "ml-auto bg-pop-sky/40")}>
            <p className="mb-1 text-xs font-bold text-slate-600">{l.who}</p>
            <Line line={l} roman={roman} open={open.includes(i)} onToggle={() => setOpen((o) => [...o, i])} />
          </li>
        ))}
      </ul>
    </div>
  );
}
