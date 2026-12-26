"use client";

import { Eye, ImageIcon, Info, Lightbulb, Sparkles, StickyNote } from "lucide-react";
import { motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { useState } from "react";
import type { ColorClasses } from "@/lib/colors";
import type { RomanizationMode } from "@/lib/progress/types";
import { firstHint, spokenTerm, termSize } from "@/lib/study-text";
import type { Card } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { ExampleSentence, PronunciationLine, readingOf, TermBreakdown } from "../card-bits";
import { useLanguage } from "../language-context";
import { ReportWord } from "../report-word";
import { Badge } from "../ui/primitives";

export type CardDirection = "recognition" | "production";

function TermBox({ card, tone, size = "xl" }: { card: Card; tone: ColorClasses; size?: "xl" | "lg" }) {
  const { code } = useLanguage();
  const fit = termSize(card.term, code);
  // Next to its meaning the word is smaller, unless it is long enough to be small already.
  const fontSize = size === "xl" || (code !== "ko" && !/^text-[4-6]xl/.test(fit)) ? fit : "text-4xl sm:text-5xl";
  return (
    <div className={cn("mx-auto inline-flex max-w-full items-center justify-center rounded-[1.75rem] px-6 py-6 sm:px-8", tone.pop)}>
      <span lang={code} className={cn("font-kr min-w-0 text-center font-black leading-tight tracking-tight", fontSize)}>{card.term}</span>
    </div>
  );
}

export function Flashcard({
  card,
  direction,
  revealed,
  onReveal,
  romanization,
  tone,
  isNew,
  levelLabel,
  topicLabel,
  onSwipe,
}: {
  card: Card;
  direction: CardDirection;
  revealed: boolean;
  onReveal: () => void;
  romanization: RomanizationMode;
  tone: ColorClasses;
  isNew: boolean;
  levelLabel?: string | null;
  topicLabel?: string | null;
  onSwipe?: (dir: "left" | "right") => void;
}) {
  const [panel, setPanel] = useState<"details" | "mnemonic" | null>(null);
  const [hint, setHint] = useState(false);
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-10, 10]);
  const leftOpacity = useTransform(x, [-140, -30], [1, 0]);
  const rightOpacity = useTransform(x, [30, 140], [0, 1]);

  const language = useLanguage();
  // Languages in Latin letters show a word's other forms here instead, which would give the answer away.
  const mode = language.has_romanization ? romanization : "after-reveal";
  const showRoman = mode === "always" || (mode === "after-reveal" && revealed);
  const firstLetter = firstHint(card, language.code);
  const reading = readingOf(card, language.code);
  const spoken = spokenTerm(card, language.code);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (!revealed || !onSwipe) return;
    if (info.offset.x > 110 || info.velocity.x > 600) onSwipe("right");
    else if (info.offset.x < -110 || info.velocity.x < -600) onSwipe("left");
  };

  return (
    <motion.div
      drag={revealed && onSwipe ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={onDragEnd}
      style={{ x, rotate }}
      onClick={() => !revealed && onReveal()}
      className={cn(
        "relative w-full touch-pan-y select-none rounded-[2.25rem] bg-card p-6 text-center shadow-card sm:p-8",
        !revealed && "cursor-pointer",
        revealed && onSwipe && "cursor-grab active:cursor-grabbing",
      )}
    >
      {/* Swipe feedback */}
      {revealed && onSwipe && (
        <>
          <motion.div
            style={{ opacity: leftOpacity }}
            className="pointer-events-none absolute left-5 top-5 z-10 font-display -rotate-12 rounded-full bg-pop-rose px-4 py-2 text-xl uppercase leading-none text-ink"
          >
            Again
          </motion.div>
          <motion.div
            style={{ opacity: rightOpacity }}
            className="pointer-events-none absolute right-5 top-5 z-10 font-display rotate-12 rounded-full bg-leaf px-4 py-2 text-xl uppercase leading-none text-ink"
          >
            Got it
          </motion.div>
        </>
      )}

      <div className="mb-5 flex items-center justify-center gap-1.5">
        {isNew && (
          <Badge className="bg-lemon text-ink">
            <Sparkles className="size-3" /> New
          </Badge>
        )}
        {card.type !== "word" && <Badge className="bg-pop-violet text-ink capitalize">{card.type}</Badge>}
        {levelLabel && <Badge className="bg-slate-100 text-slate-600">{levelLabel}</Badge>}
        {topicLabel && <Badge className="bg-slate-100 text-slate-600">{topicLabel}</Badge>}
      </div>

      {direction === "recognition" || revealed ? (
        <div className="space-y-3">
          <TermBox card={card} tone={tone} size={direction === "production" ? "lg" : "xl"} />
          {showRoman ? <PronunciationLine card={card} /> : <div className="h-6" />}
        </div>
      ) : (
        <div className="space-y-3 py-4">
          <p className="text-sm font-bold text-slate-500">How do you say</p>
          <p className="font-display text-balance text-5xl uppercase leading-[0.95] text-ink sm:text-6xl">{card.meaning}</p>
          {card.part_of_speech && <p className="text-sm text-slate-400">{card.part_of_speech}</p>}
          <div className="pt-2">
            {hint && firstLetter ? (
              <p className="text-sm text-slate-500">
                Starts with <span lang={language.code} className="font-kr text-xl font-bold text-brand-600">{firstLetter}</span>
                {language.has_romanization && card.romanization && <span className="ml-1 text-slate-400">({card.romanization.slice(0, 2)}…)</span>}
              </p>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setHint(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-lemon px-3.5 py-2 text-xs font-bold text-ink hover:bg-[#ecc91a]"
              >
                <Lightbulb className="size-3.5" /> Hint
              </button>
            )}
          </div>
        </div>
      )}

      {!revealed ? (
        <div className="mt-8 flex flex-col items-center gap-3">
          {direction === "recognition" && <AudioButton text={spoken} audioUrl={card.audio_url} size="md" />}
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Eye className="size-3.5" /> Think of the answer, then tap to reveal
          </p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="mt-5 space-y-4">
          {direction === "recognition" && (
            <div>
              <p className="font-display text-balance text-4xl uppercase leading-none text-ink sm:text-5xl">{card.meaning}</p>
              {card.part_of_speech && <p className="mt-0.5 text-sm text-slate-400">{card.part_of_speech}</p>}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            <AudioButton text={spoken} audioUrl={card.audio_url} />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPanel(panel === "details" ? null : "details");
              }}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-ink transition",
                panel === "details" ? "bg-pop-violet" : "bg-pop-violet/40 hover:bg-pop-violet/70",
              )}
            >
              <Info className="size-4" /> Details
            </button>
            {(card.mnemonic || card.image_url) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPanel(panel === "mnemonic" ? null : "mnemonic");
                }}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-bold text-ink transition",
                  panel === "mnemonic" ? "bg-pop-sky" : "bg-pop-sky/40 hover:bg-pop-sky/70",
                )}
              >
                <ImageIcon className="size-4" /> Mnemonic
              </button>
            )}
          </div>

          {panel === "mnemonic" && (
            <div className="rounded-2xl bg-pop-sky/25 p-4 text-left" onClick={(e) => e.stopPropagation()}>
              {card.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={card.image_url} alt={card.meaning} className="mb-3 max-h-48 w-full rounded-xl object-cover" />
              )}
              {card.mnemonic && (
                <p className="flex gap-2 text-sm leading-relaxed text-ink">
                  <Lightbulb className="mt-0.5 size-4 shrink-0" /> {card.mnemonic}
                </p>
              )}
            </div>
          )}

          {panel === "details" && (
            <div className="space-y-3 rounded-2xl bg-pop-violet/20 p-4 text-left" onClick={(e) => e.stopPropagation()}>
              <TermBreakdown label term={card.term} reading={card.pronunciation} romanization={card.romanization} />
              {reading && language.code !== "ja" && (
                <p className="text-sm text-slate-700">
                  <b>Pronounced</b> <span lang={language.code} className="font-kr">{reading}</span>
                  {language.code === "ko" && " — sound-change rules make it differ from the spelling."}
                </p>
              )}
              {card.notes && (
                <p className="flex gap-2 text-sm leading-relaxed text-slate-700">
                  <StickyNote className="mt-0.5 size-4 shrink-0 text-slate-500" /> {card.notes}
                </p>
              )}
            </div>
          )}

          <div onClick={(e) => e.stopPropagation()}>
            <ExampleSentence card={card} showRomanization={showRoman} />
          </div>
          <ReportWord cardId={card.id} term={card.term} />
        </motion.div>
      )}
    </motion.div>
  );
}
