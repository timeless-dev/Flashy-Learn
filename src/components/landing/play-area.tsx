"use client";

import { Undo2 } from "lucide-react";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { speak } from "@/lib/tts";
import { useMedia } from "@/lib/use-media";
import { cn } from "@/lib/utils";

interface Area {
  locale: string;
  bounds: React.RefObject<HTMLElement | null>;
  tidyCount: number;
  onMoved: () => void;
}

const AreaContext = createContext<Area | null>(null);

/** A poster whose stickers can be dragged around, and put back. They speak `locale` unless they name their own. */
export function PlayArea({
  children,
  className,
  tidyClassName,
  id,
  locale = "en-US",
}: {
  children: React.ReactNode;
  className?: string;
  tidyClassName?: string;
  id?: string;
  locale?: string;
}) {
  const bounds = useRef<HTMLElement>(null);
  const [tidyCount, setTidyCount] = useState(0);
  const [messy, setMessy] = useState(false);
  const area = useMemo(() => ({ bounds, tidyCount, locale, onMoved: () => setMessy(true) }), [tidyCount, locale]);

  return (
    <AreaContext value={area}>
      <section id={id} ref={bounds} className={cn("poster", className)}>
        {children}
        <AnimatePresence>
          {messy && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={() => {
                setTidyCount((n) => n + 1);
                setMessy(false);
              }}
              className={cn(
                "absolute bottom-5 right-5 z-30 inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-cream hover:bg-slate-700",
                tidyClassName,
              )}
            >
              <Undo2 className="size-4" /> Tidy up
            </motion.button>
          )}
        </AnimatePresence>
      </section>
    </AreaContext>
  );
}

/**
 * Drag-and-throw wrapper. Touch screens only drag sideways, so a swipe that
 * starts on a sticker still scrolls the page; pass `free` for small stickers.
 */
export function Throwable({
  children,
  className,
  rotate = 0,
  free = false,
  onTap,
  ...button
}: {
  children: React.ReactNode;
  className?: string;
  rotate?: number;
  free?: boolean;
  onTap: () => void;
} & Pick<React.AriaAttributes, "aria-label" | "aria-pressed" | "aria-expanded">) {
  const area = useContext(AreaContext);
  const touch = useMedia("(pointer: coarse)");
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const dragged = useRef(false);
  const tidyCount = area?.tidyCount ?? 0;

  useEffect(() => {
    if (!tidyCount) return;
    const spring = { type: "spring", stiffness: 260, damping: 20 } as const;
    const a = animate(x, 0, spring);
    const b = animate(y, 0, spring);
    return () => {
      a.stop();
      b.stop();
    };
  }, [tidyCount, x, y]);

  return (
    <motion.button
      type="button"
      drag={touch && !free ? "x" : true}
      dragConstraints={area?.bounds}
      dragElastic={0.18}
      dragTransition={{ power: 0.25, timeConstant: 180 }}
      style={{ x, y, rotate }}
      whileHover={{ rotate: rotate * 0.3, scale: 1.04 }}
      whileDrag={{ scale: 1.1, zIndex: 20 }}
      whileTap={{ scale: 0.97 }}
      onPointerDown={() => {
        dragged.current = false;
      }}
      onDragStart={() => {
        dragged.current = true;
        area?.onMoved();
      }}
      onClick={() => {
        // Letting go after a drag also fires a click; only a real tap counts.
        if (dragged.current) dragged.current = false;
        else onTap();
      }}
      className={cn("relative cursor-grab touch-manipulation select-none active:cursor-grabbing", className)}
      {...button}
    >
      {children}
    </motion.button>
  );
}

function useLocale(own?: string) {
  const area = useContext(AreaContext);
  return own ?? area?.locale ?? "en-US";
}

/** A sticker that says its word when tapped and shows what it means. */
export function WordSticker({
  say,
  locale: own,
  meaning,
  children,
  className,
  rotate,
  bubbleClassName,
}: {
  say: string;
  locale?: string;
  meaning: string;
  children: React.ReactNode;
  className?: string;
  rotate?: number;
  bubbleClassName?: string;
}) {
  const locale = useLocale(own);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 2600);
    return () => clearTimeout(t);
  }, [open]);

  return (
    <Throwable
      free
      rotate={rotate}
      className={className}
      aria-label={`${say}: ${meaning}. Play the sound`}
      onTap={() => {
        speak(say, { locale, rate: 0.85 });
        setOpen(true);
      }}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            initial={{ opacity: 0, y: 6, scale: 0.9, x: "-50%" }}
            animate={{ opacity: 1, y: 0, scale: 1, x: "-50%" }}
            exit={{ opacity: 0, y: 6, scale: 0.9, x: "-50%" }}
            className={cn(
              "pointer-events-none absolute left-1/2 top-full z-10 mt-1 whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-cream",
              bubbleClassName,
            )}
          >
            {meaning}
          </motion.span>
        )}
      </AnimatePresence>
    </Throwable>
  );
}

/** Flashcard-as-poster: the new word on the front, meaning on the back, art peeking over the top. */
export interface FlipStickerProps {
  term: string;
  romanization?: string;
  meaning: string;
  /** Small line under the word, e.g. which language it is. */
  label?: string;
  locale?: string;
  art: React.ReactNode;
  className?: string;
  paint: string;
  rotate: number;
}

export function FlipSticker({
  term,
  romanization,
  meaning,
  label,
  locale: own,
  art,
  className,
  paint,
  rotate,
}: FlipStickerProps) {
  const locale = useLocale(own);
  const [flipped, setFlipped] = useState(false);
  const face = "absolute inset-0 grid place-content-center gap-1 rounded-[1.6rem] px-4 text-center text-ink [backface-visibility:hidden]";
  return (
    <Throwable
      rotate={rotate}
      className={cn("block", className)}
      aria-label={flipped ? `${term} means ${meaning}. Flip back` : `${[term, label].filter(Boolean).join(", ")}. Flip to see the meaning`}
      onTap={() => {
        if (!flipped) speak(term, { locale, rate: 0.85 });
        setFlipped((f) => !f);
      }}
    >
      <span className="relative block h-28 [perspective:900px] sm:h-32">
        <motion.span
          className="absolute inset-0 block [transform-style:preserve-3d]"
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 22 }}
        >
          <span className={cn(face, paint)}>
            <span lang={locale} className={cn("font-display pt-4 leading-none", term.length > 4 ? "text-2xl sm:text-3xl" : term.length > 2 ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl")}>
              {term}
            </span>
            {label && <span className="text-sm font-bold">{label}</span>}
          </span>
          <span className={cn(face, "bg-cream [transform:rotateY(180deg)]")}>
            <span className="font-display pt-4 text-2xl uppercase leading-none sm:text-3xl">{meaning}</span>
            {romanization && <span className="text-sm font-semibold text-slate-500">{romanization}</span>}
          </span>
        </motion.span>
      </span>
      <span className="pointer-events-none absolute inset-x-0 bottom-[calc(100%-1.75rem)] flex justify-center">{art}</span>
    </Throwable>
  );
}
