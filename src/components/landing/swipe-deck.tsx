"use client";

import { ArrowRight, Check, RotateCcw, Volume2 } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { speak } from "@/lib/tts";
import { cn } from "@/lib/utils";
import { buttonVariants } from "../ui/button";

export interface DeckCard {
  term: string;
  rom?: string;
  meaning: string;
  hint: string;
  paint: string;
}

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];

function TopCard({ card, onAnswer, flipped, onFlip }: { card: DeckCard; onAnswer: (ok: boolean) => void; flipped: boolean; onFlip: () => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const again = useTransform(x, [-120, -30], [1, 0]);
  const got = useTransform(x, [30, 120], [0, 1]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (!flipped) return;
    if (info.offset.x > 100 || info.velocity.x > 600) onAnswer(true);
    else if (info.offset.x < -100 || info.velocity.x < -600) onAnswer(false);
  };

  const face = "absolute inset-0 flex flex-col items-center justify-center rounded-[2rem] p-6 text-center text-ink [backface-visibility:hidden]";

  return (
    <motion.div
      className={cn("absolute inset-0 [perspective:1200px]", flipped && "cursor-grab active:cursor-grabbing")}
      style={{ x, rotate }}
      drag={flipped ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={onDragEnd}
      variants={{
        enter: { scale: 0.94, y: 14, opacity: 0 },
        rest: { scale: 1, y: 0, opacity: 1 },
        leave: (ok: boolean) => ({ x: ok ? 420 : -420, opacity: 0, transition: { duration: 0.28 } }),
      }}
      initial="enter"
      animate="rest"
      exit="leave"
    >
      <motion.div
        className="absolute inset-0 [transform-style:preserve-3d]"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 24 }}
      >
        <button type="button" onClick={onFlip} tabIndex={flipped ? -1 : 0} aria-hidden={flipped} className={cn(face, card.paint)}>
          <span className="font-kr text-6xl font-black sm:text-7xl">{card.term}</span>
          {card.rom && <span className="mt-3 text-base font-semibold">{card.rom}</span>}
          <span className="absolute bottom-6 rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream">Say what it means, then flip</span>
        </button>
        <div aria-hidden={!flipped} className={cn(face, "bg-cream [transform:rotateY(180deg)]")}>
          <span className="font-kr text-2xl font-black text-slate-500">{card.term}</span>
          <span className="font-display mt-2 text-5xl uppercase leading-none sm:text-6xl">{card.meaning}</span>
          <span className="mt-4 max-w-64 text-[15px] leading-relaxed text-slate-600">{card.hint}</span>
        </div>
      </motion.div>
      <motion.span style={{ opacity: again }} className="font-display pointer-events-none absolute left-5 top-5 -rotate-12 rounded-full bg-lemon px-4 py-2 text-xl uppercase leading-none">
        Again
      </motion.span>
      <motion.span style={{ opacity: got }} className="font-display pointer-events-none absolute right-5 top-5 rotate-12 rounded-full bg-leaf px-4 py-2 text-xl uppercase leading-none">
        Got it
      </motion.span>
    </motion.div>
  );
}

/** A few real cards with the app's own rule: miss one and it comes back. */
export function SwipeDeck({ cards, locale, href }: { cards: DeckCard[]; locale: string; href: string }) {
  const say = (word: string) => speak(word, { locale, rate: 0.85 });
  const [queue, setQueue] = useState(() => cards.map((_, i) => i));
  const [turn, setTurn] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [lastOk, setLastOk] = useState(true);
  const [misses, setMisses] = useState(0);
  const done = queue.length === 0;
  const stuck = cards.length - queue.length;

  const answer = (ok: boolean) => {
    if (!flipped) return;
    setLastOk(ok);
    setFlipped(false);
    setTurn((t) => t + 1);
    setQueue(([first, ...rest]) => (ok ? rest : [...rest, first]));
    if (!ok) setMisses((m) => m + 1);
  };

  const flip = () => {
    setFlipped(true);
    say(cards[queue[0]].term);
  };

  const restart = () => {
    setQueue(cards.map((_, i) => i));
    setMisses(0);
    setFlipped(false);
  };

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-5 flex items-center gap-2" role="img" aria-label={`${stuck} of ${cards.length} words learned`}>
        {cards.map((d, i) => (
          <span key={d.term} className={cn("h-3 flex-1 rounded-full transition-colors duration-300", i < stuck ? "bg-ink" : "bg-ink/20")} />
        ))}
      </div>

      <div className="relative h-80">
        {done ? (
          <motion.div
            initial={{ scale: 0.85, rotate: -4 }}
            animate={{ scale: 1, rotate: -1.5 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
            className="absolute inset-0 flex flex-col items-center justify-center rounded-[2rem] bg-lemon p-6 text-center"
          >
            <p className="font-display text-6xl uppercase leading-[0.9]">{NUMBERS[cards.length] ?? cards.length} words, stuck.</p>
            <p className="mt-4 max-w-64 text-[15px] font-medium leading-relaxed">
              {misses ? "The ones you missed came straight back. The full decks do that over days and weeks." : "No misses. In the full decks they come back just before you'd forget them."}
            </p>
          </motion.div>
        ) : (
          <>
            {/* cards waiting underneath */}
            {queue.length > 2 && <div className={cn("absolute inset-0 rotate-6 rounded-[2rem]", cards[queue[2]].paint)} />}
            {queue.length > 1 && <div className={cn("absolute inset-0 -rotate-3 rounded-[2rem]", cards[queue[1]].paint)} />}
            <AnimatePresence custom={lastOk} initial={false}>
              <TopCard key={turn} card={cards[queue[0]]} flipped={flipped} onFlip={flip} onAnswer={answer} />
            </AnimatePresence>
          </>
        )}
      </div>

      <div className="mt-6 min-h-14">
        {done ? (
          <div className="flex gap-3">
            <Link href={href} className={buttonVariants({ variant: "dark", size: "xl", className: "flex-1" })}>
              Keep going <ArrowRight className="size-5" />
            </Link>
            <button type="button" onClick={restart} aria-label="Play the round again" className={buttonVariants({ variant: "cream", size: "xl", className: "w-14 px-0" })}>
              <RotateCcw className="size-5" />
            </button>
          </div>
        ) : flipped ? (
          <div className="grid grid-cols-[1fr_auto_1fr] gap-3">
            <button type="button" onClick={() => answer(false)} className={buttonVariants({ variant: "secondary", size: "xl", className: "px-4" })}>
              <RotateCcw className="size-4" /> Again
            </button>
            <button type="button" onClick={() => say(cards[queue[0]].term)} aria-label={`Hear ${cards[queue[0]].term}`} className={buttonVariants({ variant: "cream", size: "xl", className: "w-14 px-0" })}>
              <Volume2 className="size-5" />
            </button>
            <button type="button" onClick={() => answer(true)} className={buttonVariants({ variant: "dark", size: "xl", className: "px-4" })}>
              <Check className="size-5" /> Got it
            </button>
          </div>
        ) : (
          <button type="button" onClick={flip} className={buttonVariants({ variant: "dark", size: "xl", className: "w-full" })}>
            Flip the card
          </button>
        )}
      </div>
    </div>
  );
}
