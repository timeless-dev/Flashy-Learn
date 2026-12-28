"use client";

import { splitPinyin, isHan, toneOf } from "@/lib/chinese";
import { clozeParts } from "@/lib/example";
import { breakdown, romanizeSyllable } from "@/lib/hangul";
import { furigana, kanaSounds, kanaToRomaji } from "@/lib/japanese";
import type { Card } from "@/lib/types";
import { cn, escapeRegExp } from "@/lib/utils";
import { AudioButton } from "./audio-button";
import { useLanguage } from "./language-context";

/** Text colour per Mandarin tone; 0 is the neutral tone. */
const TONE_TEXT = ["text-slate-500", "text-[#c2410c]", "text-[#1b7a3b]", "text-[#6d28d9]", "text-[#0e6f9e]"];
const TONE_NAME = ["neutral tone", "1st tone, high and level", "2nd tone, rising", "3rd tone, low", "4th tone, falling"];

function Tile({ char, children, title }: { char: string; children: React.ReactNode; title?: string }) {
  const { code } = useLanguage();
  return (
    <div className="rounded-xl border border-slate-200 bg-card px-2 py-1.5 text-center" title={title}>
      <div lang={code} className="font-kr text-lg font-bold leading-none text-ink">
        {char}
      </div>
      {children}
    </div>
  );
}

/** The pieces a word is written with: Hangul letters, kana with their sound, or characters with their tone. */
export function TermBreakdown({ term, reading, romanization, label, className }: { term: string; reading?: string | null; romanization?: string | null; label?: boolean; className?: string }) {
  const { code } = useLanguage();
  let title = "Letters";
  let tiles: React.ReactNode[] = [];

  if (code === "ko") {
    tiles = breakdown(term).map((s, i) => (
      <Tile key={`${s.char}-${i}`} char={s.char}>
        <div className="font-kr mt-1 flex items-center justify-center gap-0.5 text-xs text-slate-500">
          <span className="text-brand-600">{s.initial}</span>
          <span className="text-[#1b7a3b]">{s.medial}</span>
          {s.final && <span className="text-slate-600">{s.final}</span>}
        </div>
        <div className="mt-0.5 text-[10px] text-slate-400">{romanizeSyllable(s)}</div>
      </Tile>
    ));
  } else if (code === "ja") {
    title = "Reading";
    tiles = kanaSounds(reading ?? term, romanization).map(({ kana: m, sound }, i) => (
      <Tile key={`${m}-${i}`} char={m}>
        <div className="mt-1 text-[11px] text-slate-500">{m === "っ" || m === "ッ" ? "pause" : m === "ー" ? "long" : sound}</div>
      </Tile>
    ));
  } else if (code === "zh") {
    title = "Characters";
    const chars = [...term].filter(isHan);
    const pinyin = romanization ? splitPinyin(romanization.replace(/[A-Z]{2,}/g, " "), chars.length) : null;
    tiles = chars.map((c, i) => {
      const tone = pinyin ? toneOf(pinyin[i]) : 0;
      return (
        <Tile key={`${c}-${i}`} char={c} title={pinyin ? TONE_NAME[tone] : undefined}>
          {pinyin && <div className={cn("mt-1 text-[11px] font-semibold", TONE_TEXT[tone])}>{pinyin[i]}</div>}
        </Tile>
      );
    });
  }

  if (!tiles.length) return null;
  return (
    <div className={className}>
      {label && <p className="mb-1.5 text-xs font-bold text-slate-600">{title}</p>}
      <div className="flex flex-wrap gap-1.5">{tiles}</div>
    </div>
  );
}

const MARK = "rounded-md bg-lemon/60 px-0.5 text-inherit";

/** Example sentence with the target word highlighted. */
export function Highlight({ text, term, marks }: { text: string; term: string; marks?: Card["example_marks"] }) {
  if (marks?.length)
    return clozeParts(text, marks).map((p, i) =>
      p.blank ? (
        <mark key={i} className={MARK}>
          {p.text}
        </mark>
      ) : (
        <span key={i}>{p.text}</span>
      ),
    );
  // Grammar patterns ("-고 싶다") and verbs ("먹다") rarely appear verbatim; try the stem too.
  const stem = term.replace(/^[-~]/, "").replace(/\(.*?\)/g, "").replace(/다$/, "").trim();
  const candidates = [term, stem].filter((t) => t && t.length >= 1 && text.includes(t));
  if (!candidates.length) return <span>{text}</span>;
  const re = new RegExp(`(${escapeRegExp(candidates[0])})`);
  const parts = text.split(re);
  return (
    <span>
      {parts.map((p, i) =>
        re.test(p) ? (
          <mark key={i} className={MARK}>
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </span>
  );
}

/** A Japanese example with its reading above the kanji. Falls back to the plain sentence when they don't line up. */
function WithFurigana({ text, term, marks, reading }: { text: string; term: string; marks: Card["example_marks"]; reading: string }) {
  const parts = furigana(text, reading);
  if (!parts) return <Highlight text={text} term={term} marks={marks} />;
  // Cut the marked word and the kanji groups at each other's edges, keeping each group whole.
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((n, x) => n + x.text.length, 0));
  return parts.map((p, i) => {
    const from = starts[i];
    const to = from + p.text.length;
    const hits = (marks ?? []).filter(([a, b]) => a < to && b > from);
    if (p.ruby) {
      const ruby = (
        <ruby>
          {p.text}
          <rt className="text-[0.6em] font-semibold text-slate-500">{p.ruby}</rt>
        </ruby>
      );
      return hits.length ? (
        <mark key={i} className="bg-lemon/60 text-inherit">
          {ruby}
        </mark>
      ) : (
        <span key={i}>{ruby}</span>
      );
    }
    const local = hits.map(([a, b]): [number, number] => [Math.max(a, from) - from, Math.min(b, to) - from]);
    return clozeParts(p.text, local).map((c, k) =>
      c.blank ? (
        <mark key={`${i}-${k}`} className="bg-lemon/60 text-inherit">
          {c.text}
        </mark>
      ) : (
        <span key={`${i}-${k}`}>{c.text}</span>
      ),
    );
  });
}

export function ExampleSentence({
  card,
  showRomanization = true,
}: {
  card: Pick<Card, "term" | "example" | "example_marks" | "example_romanization" | "example_translation">;
  showRomanization?: boolean;
}) {
  const { code } = useLanguage();
  if (!card.example) return null;
  const reading = showRomanization ? card.example_romanization : null;
  const ja = code === "ja" && reading;
  return (
    <div className="rounded-2xl bg-slate-50 p-3.5 text-left">
      <div className="flex items-start gap-2">
        <p lang={code} className={cn("font-kr flex-1 text-[15px] font-medium leading-relaxed text-ink", ja && "text-[17px] leading-[2.1] break-normal")}>
          {ja ? (
            <WithFurigana text={card.example} term={card.term} marks={card.example_marks} reading={reading} />
          ) : (
            <Highlight text={card.example} term={card.term} marks={card.example_marks} />
          )}
        </p>
        <AudioButton text={card.example} size="sm" label="" className="shrink-0" />
      </div>
      {reading && <p className="mt-1 text-xs italic text-slate-400">{ja ? kanaToRomaji(reading) : reading}</p>}
      {card.example_translation && <p className="mt-1 text-sm text-slate-600">{card.example_translation}</p>}
    </div>
  );
}

/** The reading to show with a word. Elsewhere the stored pronunciation only tells which words sound the same. */
export function readingOf(card: Pick<Card, "pronunciation">, lang: string): string | null {
  return lang === "ko" || lang === "ja" ? card.pronunciation : null;
}

export function PronunciationLine({ card, show = true }: { card: Card; show?: boolean }) {
  const { code, has_romanization } = useLanguage();
  const reading = readingOf(card, code);
  if (!show || (!card.romanization && !card.ipa && !reading)) return null;
  const items = [
    code === "ja" && reading && (
      <span key="kana" lang="ja" className="font-kr font-semibold text-ink">
        {reading}
      </span>
    ),
    card.romanization && (
      // Without a romanization the line shows the word's other forms, in the language itself.
      <span key="roman" lang={has_romanization ? undefined : code} className="font-medium">
        {card.romanization}
      </span>
    ),
    card.ipa && (
      <span key="ipa" className="font-serif italic text-slate-400">
        /{card.ipa}/
      </span>
    ),
    code !== "ja" && reading && (
      <span key="sound" lang={code} className="font-kr text-slate-500" title="How it's actually pronounced">
        sounds like {reading}
      </span>
    ),
  ].filter(Boolean);
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[15px] text-slate-600">
      {items.map((item, i) => (
        <span key={i} className="contents">
          {i > 0 && <span className="text-slate-300">·</span>}
          {item}
        </span>
      ))}
    </p>
  );
}
