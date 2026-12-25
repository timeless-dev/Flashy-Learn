"use client";

import { Volume2 } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { speak } from "@/lib/tts";
import { cn } from "@/lib/utils";

interface ToneWord {
  char: string;
  pinyin: string;
  meaning: string;
}

/** Syllables that are an everyday word in each of the four tones. */
const SYLLABLES: Record<string, ToneWord[]> = {
  ma: [
    { char: "妈", pinyin: "mā", meaning: "mum" },
    { char: "麻", pinyin: "má", meaning: "numb" },
    { char: "马", pinyin: "mǎ", meaning: "horse" },
    { char: "骂", pinyin: "mà", meaning: "to scold" },
  ],
  tang: [
    { char: "汤", pinyin: "tāng", meaning: "soup" },
    { char: "糖", pinyin: "táng", meaning: "sugar" },
    { char: "躺", pinyin: "tǎng", meaning: "to lie down" },
    { char: "烫", pinyin: "tàng", meaning: "burning hot" },
  ],
  shu: [
    { char: "书", pinyin: "shū", meaning: "book" },
    { char: "熟", pinyin: "shú", meaning: "ripe" },
    { char: "鼠", pinyin: "shǔ", meaning: "mouse" },
    { char: "树", pinyin: "shù", meaning: "tree" },
  ],
  wen: [
    { char: "温", pinyin: "wēn", meaning: "warm" },
    { char: "闻", pinyin: "wén", meaning: "to smell" },
    { char: "吻", pinyin: "wěn", meaning: "to kiss" },
    { char: "问", pinyin: "wèn", meaning: "to ask" },
  ],
  yan: [
    { char: "烟", pinyin: "yān", meaning: "smoke" },
    { char: "盐", pinyin: "yán", meaning: "salt" },
    { char: "眼", pinyin: "yǎn", meaning: "eye" },
    { char: "燕", pinyin: "yàn", meaning: "swallow, the bird" },
  ],
};
const TONES = [
  { name: "high", path: "M20 44H300", paint: "bg-tomato" },
  { name: "rising", path: "M20 116C120 112 220 80 300 36", paint: "bg-tangerine" },
  { name: "low", path: "M20 122C80 168 150 176 190 164 240 150 276 124 300 92", paint: "bg-leaf" },
  { name: "falling", path: "M20 36C110 52 220 110 300 168", paint: "bg-pop-violet" },
];
const COUNT = Object.keys(SYLLABLES).length * 4;

/** Which tone a drawn line comes closest to. Heights run from 0 (low) to 1 (high). */
function toneOfLine(points: { x: number; y: number }[]): number | null {
  if (points.length < 4) return null;
  const xs = points.map((p) => p.x);
  if (Math.max(...xs) - Math.min(...xs) < 0.25) return null;
  const line = [...points].sort((a, b) => a.x - b.x).map((p) => p.y);
  const start = line[0];
  const end = line[line.length - 1];
  const low = Math.min(...line);
  const high = Math.max(...line);
  if (high - low < 0.2) return high > 0.45 ? 0 : 2;
  if (start - low > 0.12 && end - low > 0.12) return 2;
  return end > start ? 1 : 3;
}

/** Draw a melody with your finger and hear which word it makes. */
export function ToneBender() {
  const [syllable, setSyllable] = useState("ma");
  const [tone, setTone] = useState<number | null>(null);
  const [line, setLine] = useState<{ x: number; y: number }[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [plays, setPlays] = useState(0);
  const drawing = useRef(false);

  const word = tone === null ? null : SYLLABLES[syllable][tone];

  const land = (to: number) => {
    const w = SYLLABLES[syllable][to];
    setTone(to);
    setPlays((p) => p + 1);
    setFound((f) => (f.includes(w.char) ? f : [...f, w.char]));
    speak(w.char, { locale: "zh-CN", rate: 0.8 });
  };

  const at = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - box.left) / box.width, y: 1 - (e.clientY - box.top) / box.height };
  };
  const finish = () => {
    if (!drawing.current) return;
    drawing.current = false;
    const to = toneOfLine(line);
    setLine([]);
    if (to !== null) land(to);
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Syllable">
        {Object.keys(SYLLABLES).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === syllable}
            onClick={() => {
              setSyllable(s);
              setTone(null);
            }}
            className={cn("font-display h-12 rounded-full px-5 text-2xl leading-none transition", s === syllable ? "bg-ink text-cream" : "bg-cream/80 hover:bg-cream")}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1.5fr_1fr]">
        <div className="relative overflow-hidden rounded-[1.8rem] bg-cream">
          <svg
            viewBox="0 0 320 200"
            className="block w-full cursor-crosshair touch-none select-none"
            role="img"
            aria-label="Drawing area for the melody. The buttons below do the same."
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drawing.current = true;
              setTone(null);
              setLine([at(e)]);
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const p = at(e);
              setLine((l) => (l.length < 400 ? [...l, p] : l));
            }}
            onPointerUp={finish}
            onPointerCancel={finish}
          >
            {[36, 68, 100, 132, 164].map((y) => (
              <path key={y} d={`M12 ${y}H308`} stroke="#1c1210" strokeOpacity=".12" strokeWidth="2" />
            ))}
            {tone === null && line.length === 0 && TONES.map((t) => <path key={t.name} d={t.path} fill="none" stroke="#1c1210" strokeOpacity=".16" strokeWidth="7" strokeLinecap="round" strokeDasharray="1 14" />)}
            {line.length > 1 && (
              <polyline points={line.map((p) => `${p.x * 320},${(1 - p.y) * 200}`).join(" ")} fill="none" stroke="#f8410f" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            )}
            {tone !== null && (
              <motion.path
                key={`${syllable}-${tone}-${plays}`}
                d={TONES[tone].path}
                fill="none"
                stroke="#f8410f"
                strokeWidth="11"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.55, ease: "easeInOut" }}
              />
            )}
          </svg>
          {tone === null && line.length === 0 && (
            <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-sm font-bold">Draw a line: flat, up, dipping or down</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => tone !== null && land(tone)}
          disabled={!word}
          aria-label={word ? `Hear ${word.pinyin}` : "No word yet"}
          className={cn("relative flex min-h-40 flex-col items-center justify-center rounded-[1.8rem] p-4 transition-colors duration-300", word ? "bg-lemon" : "bg-cream/60")}
        >
          {word ? (
            <>
              <motion.span key={word.char} initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 380, damping: 14 }} lang="zh" className="font-kr text-7xl font-black leading-none">
                {word.char}
              </motion.span>
              <Volume2 className="absolute bottom-3 right-3 size-5 opacity-60" />
            </>
          ) : (
            <span className="font-display text-5xl leading-none opacity-40">{syllable}</span>
          )}
        </button>
      </div>

      <p className="mt-4 min-h-14 text-center" aria-live="polite">
        {word ? (
          <>
            <span className="font-display block text-3xl uppercase leading-none">{word.meaning}</span>
            <span className="mt-1 block text-sm font-semibold">
              {word.pinyin}, the {TONES[tone!].name} tone
            </span>
          </>
        ) : (
          <span className="mt-2 block font-semibold">Same letters, four melodies, four different words.</span>
        )}
      </p>

      <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
        {SYLLABLES[syllable].map((w, i) => (
          <button
            key={w.char}
            type="button"
            onClick={() => land(i)}
            aria-label={`${w.pinyin}, ${TONES[i].name} tone`}
            className={cn("flex flex-col items-center rounded-[1.3rem] px-1 py-3 text-ink transition hover:-rotate-2 hover:scale-105", TONES[i].paint, tone === i && "outline-4 outline-offset-2 outline-ink")}
          >
            <span className="font-kr text-xl font-black leading-tight sm:text-2xl">{w.pinyin}</span>
            <span className="text-xs font-bold">{TONES[i].name}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-center text-sm font-bold">
        {found.length} of {COUNT} words heard
      </p>
    </div>
  );
}
