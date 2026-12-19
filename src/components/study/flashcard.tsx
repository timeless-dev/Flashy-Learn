"use client";

import { Eye, ImageIcon, Info, Lightbulb, Sparkles, StickyNote } from "lucide-react";
import { motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { useState } from "react";
import type { ColorClasses } from "@/lib/colors";
import { breakdown } from "@/lib/hangul";
import type { RomanizationMode } from "@/lib/progress/types";
import type { Card } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AudioButton } from "../audio-button";
import { ExampleSentence, JamoBreakdown, PronunciationLine } from "../card-bits";
import { Badge } from "../ui/primitives";

export type CardDirection = "recognition" | "production";

function TermBox({ card, tone, size = "xl" }: { card: Card; tone: ColorClasses; size?: "xl" | "lg" }) {
  const len = Array.from(card.term).length;
  const fontSize =
    size === "lg"
      ? "text-4xl sm:text-5xl"
      : len <= 3
        ? "text-6xl sm:text-7xl"
        : len <= 6
          ? "text-5xl sm:text-6xl"
          : len <= 10
            ? "text-4xl sm:text-5xl"
            : "text-3xl sm:text-4xl";
  return (
    <div className={cn("mx-auto inline-flex max-w-full items-center justify-center rounded-3xl px-8 py-5", tone.softer)}>
      <span className={cn("font-kr break-keep text-center font-black leading-tight tracking-tight", tone.text, fontSize)}>{card.term}</span>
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

  const showRoman = romanization === "always" || (romanization === "after-reveal" && revealed);
  const firstSyllable = breakdown(card.term)[0];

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
        "relative w-full touch-pan-y select-none rounded-[2rem] border border-slate-200/80 bg-white p-6 text-center shadow-card sm:p-8",
        !revealed && "cursor-pointer",
        revealed && onSwipe && "cursor-grab active:cursor-grabbing",
      )}
    >
      {/* Swipe feedback */}
      {revealed && onSwipe && (
        <>
          <motion.div
            style={{ opacity: leftOpacity }}
            className="pointer-events-none absolute left-5 top-5 z-10 -rotate-12 rounded-xl border-2 border-rose-400 px-3 py-1 text-sm font-black uppercase text-rose-500"
          >
            Again
          </motion.div>
          <motion.div
            style={{ opacity: rightOpacity }}
            className="pointer-events-none absolute right-5 top-5 z-10 rotate-12 rounded-xl border-2 border-emerald-400 px-3 py-1 text-sm font-black uppercase text-emerald-500"
          >
            Got it
          </motion.div>
        </>
      )}

      <div className="mb-5 flex items-center justify-center gap-1.5">
        {isNew && (
          <Badge className="bg-sky-50 text-sky-700">
            <Sparkles className="size-3" /> New
          </Badge>
        )}
        {card.type !== "word" && <Badge className="bg-violet-50 text-violet-700 capitalize">{card.type}</Badge>}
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
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">How do you say…</p>
          <p className="text-3xl font-extrabold leading-tight text-ink text-balance sm:text-4xl">{card.meaning}</p>
          {card.part_of_speech && <p className="text-sm text-slate-400">{card.part_of_speech}</p>}
          <div className="pt-2">
            {hint && firstSyllable ? (
              <p className="text-sm text-slate-500">
                Starts with <span className="font-kr text-xl font-bold text-brand-600">{firstSyllable.char}</span>
                {card.romanization && <span className="ml-1 text-slate-400">({card.romanization.slice(0, 2)}…)</span>}
              </p>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setHint(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
              >
                <Lightbulb className="size-3.5" /> Hint
              </button>
            )}
          </div>
        </div>
      )}

      {!revealed ? (
        <div className="mt-8 flex flex-col items-center gap-3">
          {direction === "recognition" && <AudioButton text={card.term} audioUrl={card.audio_url} size="md" />}
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Eye className="size-3.5" /> Think of the answer, then tap to reveal
          </p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="mt-5 space-y-4">
          {direction === "recognition" && (
            <div>
              <p className="text-2xl font-bold leading-snug text-ink text-balance">{card.meaning}</p>
              {card.part_of_speech && <p className="mt-0.5 text-sm text-slate-400">{card.part_of_speech}</p>}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2">
            <AudioButton text={card.term} audioUrl={card.audio_url} />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPanel(panel === "details" ? null : "details");
              }}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition",
                panel === "details" ? "border-violet-300 bg-violet-100 text-violet-800" : "border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100",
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
                  "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition",
                  panel === "mnemonic" ? "border-sky-300 bg-sky-100 text-sky-800" : "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100",
                )}
              >
                <ImageIcon className="size-4" /> Mnemonic
              </button>
            )}
          </div>

          {panel === "mnemonic" && (
            <div className="rounded-2xl bg-sky-50 p-4 text-left" onClick={(e) => e.stopPropagation()}>
              {card.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={card.image_url} alt={card.meaning} className="mb-3 max-h-48 w-full rounded-xl object-cover" />
              )}
              {card.mnemonic && (
                <p className="flex gap-2 text-sm leading-relaxed text-sky-900">
                  <Lightbulb className="mt-0.5 size-4 shrink-0" /> {card.mnemonic}
                </p>
              )}
            </div>
          )}

          {panel === "details" && (
            <div className="space-y-3 rounded-2xl bg-violet-50/60 p-4 text-left" onClick={(e) => e.stopPropagation()}>
              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-500">Letters</p>
                <JamoBreakdown text={card.term} />
              </div>
              {card.pronunciation && (
                <p className="text-sm text-slate-700">
                  <b>Pronounced</b> <span className="font-kr">{card.pronunciation}</span> — sound-change rules make it differ from the spelling.
                </p>
              )}
              {card.notes && (
                <p className="flex gap-2 text-sm leading-relaxed text-slate-700">
                  <StickyNote className="mt-0.5 size-4 shrink-0 text-violet-400" /> {card.notes}
                </p>
              )}
            </div>
          )}

          <div onClick={(e) => e.stopPropagation()}>
            <ExampleSentence card={card} showRomanization={showRoman} />
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
