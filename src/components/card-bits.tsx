"use client";

import { breakdown, hasHangul, romanizeSyllable } from "@/lib/hangul";
import type { Card } from "@/lib/types";
import { cn, escapeRegExp } from "@/lib/utils";
import { AudioButton } from "./audio-button";

/** Hangul syllable blocks with the letters (jamo) that build each one. */
export function JamoBreakdown({ text, className }: { text: string; className?: string }) {
  const syllables = breakdown(text);
  if (!syllables.length) return null;
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {syllables.map((s, i) => (
        <div key={`${s.char}-${i}`} className="rounded-xl border border-slate-200 bg-card px-2 py-1.5 text-center">
          <div className="font-kr text-lg font-bold leading-none text-ink">{s.char}</div>
          <div className="font-kr mt-1 flex items-center justify-center gap-0.5 text-xs text-slate-500">
            <span className="text-brand-600">{s.initial}</span>
            <span className="text-[#1b7a3b]">{s.medial}</span>
            {s.final && <span className="text-slate-600">{s.final}</span>}
          </div>
          <div className="mt-0.5 text-[10px] text-slate-400">{romanizeSyllable(s)}</div>
        </div>
      ))}
    </div>
  );
}

/** Example sentence with the target word highlighted. */
export function Highlight({ text, term, className }: { text: string; term: string; className?: string }) {
  // Grammar patterns ("-고 싶다") and verbs ("먹다") rarely appear verbatim; try the stem too.
  const stem = term.replace(/^[-~]/, "").replace(/\(.*?\)/g, "").replace(/다$/, "").trim();
  const candidates = [term, stem].filter((t) => t && t.length >= 1 && text.includes(t));
  if (!candidates.length) return <span className={className}>{text}</span>;
  const re = new RegExp(`(${escapeRegExp(candidates[0])})`);
  const parts = text.split(re);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        re.test(p) ? (
          <mark key={i} className="rounded-md bg-lemon/60 px-0.5 text-inherit">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </span>
  );
}

export function ExampleSentence({
  card,
  showRomanization = true,
}: {
  card: Pick<Card, "term" | "example" | "example_romanization" | "example_translation">;
  showRomanization?: boolean;
}) {
  if (!card.example) return null;
  return (
    <div className="rounded-2xl bg-slate-50 p-3.5 text-left">
      <div className="flex items-start gap-2">
        <p className="font-kr flex-1 text-[15px] font-medium leading-relaxed text-ink">
          <Highlight text={card.example} term={card.term} />
        </p>
        <AudioButton text={card.example} size="sm" label="" className="shrink-0" />
      </div>
      {showRomanization && card.example_romanization && (
        <p className="mt-1 text-xs italic text-slate-400">{card.example_romanization}</p>
      )}
      {card.example_translation && <p className="mt-1 text-sm text-slate-600">{card.example_translation}</p>}
    </div>
  );
}

export function PronunciationLine({ card, show = true }: { card: Card; show?: boolean }) {
  if (!show) return null;
  const bits = [card.romanization, card.ipa ? `/${card.ipa}/` : null].filter(Boolean);
  if (!bits.length && !card.pronunciation) return null;
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[15px] text-slate-600">
      {card.romanization && <span className="font-medium">{card.romanization}</span>}
      {card.ipa && (
        <>
          <span className="text-slate-300">·</span>
          <span className="font-serif italic text-slate-400">/{card.ipa}/</span>
        </>
      )}
      {card.pronunciation && (
        <>
          <span className="text-slate-300">·</span>
          <span className="font-kr text-slate-500" title="How it's actually pronounced">
            sounds like {card.pronunciation}
          </span>
        </>
      )}
    </p>
  );
}

export function cardHasHangul(card: Card) {
  return hasHangul(card.term);
}
