"use client";

import { ChevronDown, ChevronUp, Volume2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { speak } from "@/lib/tts";
import { cn } from "@/lib/utils";

const PEOPLE = [
  { es: "yo", en: "I" },
  { es: "tú", en: "you" },
  { es: "ella", en: "she" },
  { es: "nosotros", en: "we" },
  { es: "ellos", en: "they" },
];
const TIMES = [
  { es: "hoy", en: "Today" },
  { es: "ayer", en: "Yesterday" },
  { es: "mañana", en: "Tomorrow" },
];

interface Verb {
  es: string;
  /** Present, he/she present, past. */
  en: [string, string, string];
  /** Today and yesterday for the five people; "|" splits off the ending. */
  today: string;
  yesterday: string;
  /** What the future endings are added to. */
  future: string;
}

const VERBS: Verb[] = [
  { es: "bailar", en: ["dance", "dances", "danced"], today: "bail|o bail|as bail|a bail|amos bail|an", yesterday: "bail|é bail|aste bail|ó bail|amos bail|aron", future: "bailar" },
  { es: "comer", en: ["eat", "eats", "ate"], today: "com|o com|es com|e com|emos com|en", yesterday: "com|í com|iste com|ió com|imos com|ieron", future: "comer" },
  { es: "hablar", en: ["speak", "speaks", "spoke"], today: "habl|o habl|as habl|a habl|amos habl|an", yesterday: "habl|é habl|aste habl|ó habl|amos habl|aron", future: "hablar" },
  { es: "dormir", en: ["sleep", "sleeps", "slept"], today: "duerm|o duerm|es duerm|e dorm|imos duerm|en", yesterday: "dorm|í dorm|iste durm|ió dorm|imos durm|ieron", future: "dormir" },
  { es: "salir", en: ["go out", "goes out", "went out"], today: "salg|o sal|es sal|e sal|imos sal|en", yesterday: "sal|í sal|iste sal|ió sal|imos sal|ieron", future: "saldr" },
  { es: "leer", en: ["read", "reads", "read"], today: "le|o le|es le|e le|emos le|en", yesterday: "le|í le|íste le|yó le|ímos le|yeron", future: "leer" },
  { es: "trabajar", en: ["work", "works", "worked"], today: "trabaj|o trabaj|as trabaj|a trabaj|amos trabaj|an", yesterday: "trabaj|é trabaj|aste trabaj|ó trabaj|amos trabaj|aron", future: "trabajar" },
  { es: "ir", en: ["go", "goes", "went"], today: "v|oy v|as v|a v|amos v|an", yesterday: "f|ui f|uiste f|ue f|uimos f|ueron", future: "ir" },
];
const FUTURE = ["é", "ás", "á", "emos", "án"];

type At = [number, number, number];
const REELS = [TIMES.map((t) => t.es), PEOPLE.map((p) => p.es), VERBS.map((v) => v.es)];
const LABELS = ["when", "who", "verb"] as const;
const PAINT = ["bg-lemon", "bg-candy", "bg-leaf"] as const;
const STOP_AT = [7, 12, 17];

function build([t, p, v]: At) {
  const verb = VERBS[v];
  const [stem, ending] = t === 2 ? [verb.future, FUTURE[p]] : (t === 0 ? verb.today : verb.yesterday).split(" ")[p].split("|");
  const english = t === 0 ? verb.en[p === 2 ? 1 : 0] : t === 1 ? verb.en[2] : `will ${verb.en[0]}`;
  return { stem, ending, english: `${TIMES[t].en} ${PEOPLE[p].en} ${english}`, spoken: `${TIMES[t].es} ${PEOPLE[p].es} ${stem}${ending}` };
}

const any = (n: number) => Math.floor(Math.random() * n);

/** Three reels, one verb form: who and when decide the ending. */
export function VerbSpinner() {
  const [at, setAt] = useState<At>([0, 0, 0]);
  const [dir, setDir] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [seen, setSeen] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);

  const form = build(at);
  const say = (text: string) => speak(text, { locale: "es-ES", rate: 0.85 });
  const land = (to: At) => {
    const { spoken } = build(to);
    setSeen((s) => (s.includes(spoken) ? s : [...s, spoken]));
    say(spoken);
  };
  const step = (reel: number, by: number) => {
    const next = [...at] as At;
    next[reel] = (next[reel] + by + REELS[reel].length) % REELS[reel].length;
    setDir(by);
    setAt(next);
    land(next);
  };
  const spin = () => {
    if (spinning) return;
    const target = REELS.map((r) => any(r.length)) as At;
    if (target.join() === at.join()) target[2] = (target[2] + 1) % VERBS.length;
    if (reduced) {
      setAt(target);
      land(target);
      return;
    }
    let tick = 0;
    setDir(1);
    setSpinning(true);
    timer.current = setInterval(() => {
      tick++;
      setAt(REELS.map((r, i) => (tick >= STOP_AT[i] ? target[i] : any(r.length))) as At);
      if (tick >= STOP_AT[2]) {
        if (timer.current) clearInterval(timer.current);
        setSpinning(false);
        land(target);
      }
    }, 75);
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {REELS.map((words, r) => (
          <div key={LABELS[r]} role="group" aria-label={LABELS[r]} className={cn("flex flex-col items-center rounded-[1.4rem] p-1.5 sm:rounded-[1.8rem] sm:p-2", PAINT[r])}>
            <button type="button" onClick={() => step(r, -1)} disabled={spinning} aria-label={`Previous: ${LABELS[r]}`} className="grid h-9 w-full place-items-center rounded-full transition hover:bg-ink/10 disabled:opacity-40">
              <ChevronUp className="size-5" strokeWidth={3} />
            </button>
            <div className="relative grid h-16 w-full place-items-center overflow-hidden rounded-2xl bg-cream sm:h-24">
              <AnimatePresence initial={false} custom={dir}>
                <motion.span
                  key={words[at[r]]}
                  custom={dir}
                  variants={{ enter: (d: number) => ({ y: `${d * 160}%` }), rest: { y: "0%" }, leave: (d: number) => ({ y: `${d * -160}%` }) }}
                  initial="enter"
                  animate="rest"
                  exit="leave"
                  transition={spinning ? { duration: 0.07, ease: "linear" } : { type: "spring", stiffness: 420, damping: 30 }}
                  lang="es"
                  className="absolute text-lg font-black sm:text-3xl"
                >
                  {words[at[r]]}
                </motion.span>
              </AnimatePresence>
            </div>
            <button type="button" onClick={() => step(r, 1)} disabled={spinning} aria-label={`Next: ${LABELS[r]}`} className="grid h-9 w-full place-items-center rounded-full transition hover:bg-ink/10 disabled:opacity-40">
              <ChevronDown className="size-5" strokeWidth={3} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => land(at)}
        disabled={spinning}
        aria-label={`Hear ${form.spoken}`}
        className="group relative mt-3 flex min-h-32 w-full items-center justify-center rounded-[1.8rem] bg-cream p-4 sm:min-h-40"
      >
        <motion.span
          key={spinning ? "spin" : form.spoken}
          initial={spinning ? false : { scale: 0.8, rotate: -4 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 14 }}
          lang="es"
          className="text-[clamp(2.6rem,13vw,5.5rem)] font-black leading-none"
        >
          {form.stem}
          <span className="text-poppy">{form.ending}</span>
        </motion.span>
        <Volume2 className="absolute bottom-3 right-4 size-5 opacity-60 transition group-hover:opacity-100" />
      </button>

      <p className="mt-4 min-h-10 text-center" aria-live="polite">
        <span className="font-display text-3xl uppercase leading-none">{spinning ? "Spinning…" : form.english}</span>
      </p>
      <div className="mt-3 flex justify-center">
        <button type="button" onClick={spin} disabled={spinning} className="h-14 w-full max-w-sm rounded-full bg-ink text-base font-bold text-cream transition hover:bg-slate-700 active:scale-[0.98] disabled:opacity-60">
          {seen.length ? "Spin again" : "Spin the verb"}
        </button>
      </div>
      <p className="mt-4 text-center text-sm font-bold">
        {seen.length} of {PEOPLE.length * TIMES.length * VERBS.length} forms heard
      </p>
    </div>
  );
}
