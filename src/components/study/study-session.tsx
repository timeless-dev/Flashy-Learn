"use client";

import { ArrowLeftRight, CheckCircle2, Eye, EyeOff, Sparkles, Undo2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { color } from "@/lib/colors";
import { applyRating, getScheduler, isDue, previewIntervals, RATINGS } from "@/lib/progress/srs";
import { newWordsLeft } from "@/lib/progress/practice";
import type { LessonLinks } from "@/lib/lessons/links";
import { useProgress } from "@/lib/progress/provider";
import { today, xpFor } from "@/lib/progress/stats";
import type { RatingValue, SrsRecord } from "@/lib/progress/types";
import { sessionWords } from "@/lib/session-words";
import { spokenTerm } from "@/lib/study-text";
import { speak } from "@/lib/tts";
import type { Card, Level, Topic } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { cn, dayKey, formatInterval, scopeQuery, shuffle } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { LearnThis } from "../lessons/lesson-link";
import { MoonRabbit } from "../art/illustrations";
import { SessionSkeleton, SessionTopBar } from "../session-ui";
import { buttonVariants } from "../ui/button";
import { Kbd } from "../ui/primitives";
import { Flashcard, type CardDirection } from "./flashcard";
import { SessionIntro } from "./session-intro";
import { SessionSummary, type ReviewResult } from "./session-summary";

type Kind = "new" | "learning" | "review";

interface QueueItem {
  uid: string;
  card: Card;
  kind: Kind;
  dir: CardDirection;
}

interface HistoryEntry extends ReviewResult {
  uid: string;
  item: QueueItem;
  prev: SrsRecord | null;
  next: SrsRecord;
  requeuedUid: string | null;
  logId?: string;
  persist: Promise<void>;
}

type Phase = "loading" | "empty" | "intro" | "studying" | "done" | "error";

const RATING_STYLE: Record<RatingValue, string> = {
  1: "bg-pop-rose hover:brightness-95",
  2: "bg-lemon hover:brightness-95",
  3: "bg-leaf hover:brightness-95",
  4: "bg-pop-sky hover:brightness-95",
};

let uidCounter = 0;
const uid = () => `q${++uidCounter}`;

function interleave(due: QueueItem[], fresh: QueueItem[]): QueueItem[] {
  if (!fresh.length) return due;
  if (!due.length) return fresh;
  const out: QueueItem[] = [];
  const step = Math.max(1, Math.floor(due.length / (fresh.length + 1)));
  let f = 0;
  due.forEach((d, i) => {
    out.push(d);
    if ((i + 1) % step === 0 && f < fresh.length) out.push(fresh[f++]);
  });
  while (f < fresh.length) out.push(fresh[f++]);
  return out;
}

export function StudySession({ topics, levels, lessons }: { topics: Topic[]; levels: Level[]; lessons: LessonLinks }) {
  const language = useLanguage();
  const lang = language.code;
  const search = useSearchParams();
  const topic = search.get("topic");
  const level = search.get("level");
  const idsParam = search.get("ids");
  const extra = Number(search.get("extra") ?? 0);
  const cram = search.get("cram") === "1";
  const { store, settings, settingsReady, updateSettings, notifyChange, authReady } = useProgress();

  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [states, setStates] = useState<Map<string, SrsRecord>>(new Map());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [revealed, setRevealed] = useState(false);
  /** The learner's first flashcard session: the answer buttons explain themselves. */
  const [first, setFirst] = useState(false);
  const [exitDir, setExitDir] = useState<1 | -1>(1);
  const [nextDueAt, setNextDueAt] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [endedAt, setEndedAt] = useState<number>(0);
  const now = useNow(30_000);
  const [loadKey, setLoadKey] = useState(0);
  const [scheduler, setScheduler] = useState<Awaited<ReturnType<typeof getScheduler>> | null>(null);
  const shownAt = useRef(0);

  const topicObj = topics.find((t) => t.slug === topic);
  const levelObj = levels.find((l) => l.slug === level);
  const scopeLabel = idsParam ? "Selected words" : topicObj?.name ?? (levelObj ? `${levelObj.tier ?? ""} ${levelObj.name}`.trim() : "All words");
  // Words missed in a lesson's test: afterwards the learner goes back to that test.
  const lessonSlug = lessons.lessons.find((l) => l.slug === search.get("lesson"))?.slug;
  const lessonTest = lessonSlug ? `/${lang}/lessons/${lessonSlug}/start?test=1` : null;
  const exitHref = lessonTest ?? (topicObj ? `/${lang}/topics/${topicObj.slug}` : levelObj ? `/${lang}/levels/${levelObj.slug}` : `/${lang}`);
  const levelBySlug = useMemo(() => new Map(levels.map((l) => [l.slug, l])), [levels]);
  const topicBySlug = useMemo(() => new Map(topics.map((t) => [t.slug, t])), [topics]);

  // ── Build the session ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!authReady || !settingsReady) return;
    let cancelled = false;
    (async () => {
      setPhase("loading");
      try {
        const [sched, st, activity] = await Promise.all([getScheduler(), store.loadStates(lang), store.loadActivity(400)]);
        const now = new Date();
        const inScope = (r: SrsRecord) =>
          (!topic || (r.topic_slugs ?? []).includes(topic)) && (!level || r.level_slug === level);

        let body: Record<string, unknown>;
        if (idsParam) {
          body = { ids: idsParam.split(",").filter(Boolean) };
        } else if (cram) {
          // Practice ahead: the seen cards you're most likely to forget soonest.
          const seen = [...st.values()].filter((r) => r.state !== 0 && inScope(r));
          seen.sort((a, b) => a.stability - b.stability);
          body = { ids: seen.slice(0, settings.sessionSize).map((r) => r.card_id) };
        } else {
          const due = [...st.values()].filter((r) => isDue(r, now) && inScope(r));
          due.sort((a, b) => a.due.localeCompare(b.due));
          const newToday = today(activity, lang, now).new_cards;
          const newLimit = extra > 0 ? extra : newWordsLeft(settings.newPerDay, newToday, st.size);
          body = {
            topic,
            level,
            dueIds: due.slice(0, settings.sessionSize).map((r) => r.card_id),
            excludeIds: [...st.keys()],
            newLimit: Math.min(newLimit, settings.sessionSize),
          };
        }

        const res = await fetch(`/api/${lang}/queue`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json()) as { due?: Card[]; fresh?: Card[]; error?: string };
        if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
        if (cancelled) return;

        const pickDir = (isNewCard: boolean): CardDirection => {
          if (isNewCard) return "recognition"; // first exposure: see the word, learn its meaning
          if (settings.direction === "mixed") return Math.random() < 0.5 ? "recognition" : "production";
          return settings.direction;
        };
        const dueCards = data.due ?? [];
        const dueItems: QueueItem[] = (idsParam || cram ? shuffle(dueCards) : dueCards).map((card) => {
          const r = st.get(card.id);
          const kind: Kind = !r || r.state === 0 ? "new" : r.state === 2 ? "review" : "learning";
          return { uid: uid(), card, kind, dir: pickDir(kind === "new") };
        });
        const room = Math.max(0, settings.sessionSize - dueItems.length);
        const freshItems: QueueItem[] = (data.fresh ?? [])
          .slice(0, extra > 0 ? extra : room)
          .map((card) => ({ uid: uid(), card, kind: "new", dir: "recognition" }));

        const q = interleave(dueItems, freshItems);
        let soonest: number | null = null;
        for (const r of st.values()) {
          if (r.state === 0) continue;
          const t = new Date(r.due).getTime();
          if (t > now.getTime() && (soonest === null || t < soonest)) soonest = t;
        }
        setScheduler(sched);
        setStates(st);
        setFirst(!activity.some((a) => a.reviews > 0));
        setQueue(q);
        setHistory([]);
        setRevealed(false);
        setNextDueAt(soonest);
        setPhase(q.length ? "intro" : "empty");
      } catch (e) {
        if (cancelled) return;
        setError((e as Error).message);
        setPhase("error");
      }
    })();
    return () => {
      cancelled = true;
    };
    // Settings are read once per session on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, settingsReady, store, lang, topic, level, idsParam, extra, cram, loadKey]);

  // Refresh the rest of the app (dashboard counts, streak) when leaving.
  useEffect(() => () => notifyChange(), [notifyChange]);

  const current = queue[0];

  useEffect(() => {
    shownAt.current = Date.now();
  }, [current?.uid]);

  const intervals = useMemo(() => {
    if (!current || !scheduler) return null;
    return previewIntervals(scheduler, states.get(current.card.id), current.card, new Date());
  }, [current, scheduler, states]);

  /** From the intro to the first card. The clock starts here, so looking through the words isn't timed. */
  const start = useCallback(() => {
    shownAt.current = Date.now();
    setStartedAt(Date.now());
    setPhase("studying");
    window.scrollTo(0, 0);
  }, []);

  const reveal = useCallback(() => {
    if (!current || revealed) return;
    setRevealed(true);
    if (settings.autoplayAudio) {
      speak(spokenTerm(current.card, language.code), { locale: language.tts_locale, rate: settings.speechRate, audioUrl: current.card.audio_url });
    }
  }, [current, revealed, settings.autoplayAudio, settings.speechRate, language.code, language.tts_locale]);

  const rate = useCallback(
    (rating: RatingValue) => {
      if (!current || !revealed || !scheduler) return;
      const now = new Date();
      const card = current.card;
      const prev = states.get(card.id) ?? null;
      const next = applyRating(scheduler, prev, card, rating, now);
      const wasNew = !prev || prev.state === 0;
      const xp = xpFor(rating);

      let rest = queue.slice(1);
      let requeuedUid: string | null = null;
      const dueIn = new Date(next.due).getTime() - now.getTime();
      if (dueIn < 20 * 60_000) {
        // Still in a short learning step: bring it back later in this session.
        const again: QueueItem = { ...current, uid: uid(), kind: "learning" };
        requeuedUid = again.uid;
        const pos = Math.min(rest.length, rating === 1 ? 3 : 6);
        rest = [...rest.slice(0, pos), again, ...rest.slice(pos)];
      }

      const entryUid = uid();
      const persist = (async () => {
        try {
          await store.saveState(next);
          const logId = await store.addLog({
            card_id: card.id,
            language_code: lang,
            rating,
            state_before: prev?.state ?? 0,
            reviewed_at: now.toISOString(),
            duration_ms: Math.min(120_000, Date.now() - shownAt.current),
            mode: cram ? "cram" : "flashcards",
          });
          await store.bumpActivity(lang, dayKey(now), { reviews: 1, new_cards: wasNew ? 1 : 0, xp });
          setHistory((h) => h.map((e) => (e.uid === entryUid ? { ...e, logId } : e)));
          // The summary is already on screen by now; let it count this last review.
          if (rest.length === 0) notifyChange();
        } catch (e) {
          toast.error(`Couldn't save your review: ${(e as Error).message}`);
        }
      })();

      setExitDir(rating === 1 ? -1 : 1);
      setHistory((h) => [
        ...h,
        { uid: entryUid, item: current, card, rating, wasNew, xp, prev, next, requeuedUid, persist },
      ]);
      setStates((s) => new Map(s).set(card.id, next));
      setQueue(rest);
      setRevealed(false);
      if (rest.length === 0) {
        setEndedAt(Date.now());
        setPhase("done");
      }
    },
    [current, revealed, scheduler, states, queue, store, lang, cram, notifyChange],
  );

  const undo = useCallback(async () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setQueue((q) => [last.item, ...q.filter((i) => i.uid !== last.requeuedUid)]);
    setStates((s) => {
      const m = new Map(s);
      if (last.prev) m.set(last.card.id, last.prev);
      else m.delete(last.card.id);
      return m;
    });
    setRevealed(true);
    setPhase("studying");
    try {
      await last.persist;
      if (last.prev) await store.saveState(last.prev);
      else await store.deleteState(lang, last.card.id);
      const logId = last.logId;
      if (logId) await store.deleteLog(lang, logId);
      await store.bumpActivity(lang, dayKey(new Date(last.next.last_review ?? Date.now())), {
        reviews: -1,
        new_cards: last.wasNew ? -1 : 0,
        xp: -last.xp,
      });
    } catch (e) {
      toast.error(`Undo failed: ${(e as Error).message}`);
    }
  }, [history, store, lang]);

  // ── Keyboard shortcuts ─────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== "studying") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.metaKey || e.altKey) return;
      if ((e.key === "z" && e.ctrlKey) || e.key === "u" || e.key === "U") {
        e.preventDefault();
        undo();
        return;
      }
      if (e.ctrlKey) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!revealed) reveal();
        else rate(3);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        rate(Number(e.key) as RatingValue);
      } else if (e.key === "r" || e.key === "R") {
        if (current) speak(spokenTerm(current.card, language.code), { locale: language.tts_locale, rate: settings.speechRate, audioUrl: current.card.audio_url });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, revealed, reveal, rate, undo, current, language.code, language.tts_locale, settings.speechRate]);

  // ── Render ─────────────────────────────────────────────────────────────────
  const completed = history.length;
  const counts = useMemo(() => {
    const c = { new: 0, learning: 0, review: 0 };
    for (const i of queue) c[i.kind]++;
    return c;
  }, [queue]);

  const topBarRight = (
    <>
      <button
        type="button"
        title={`Direction: ${settings.direction}`}
        onClick={() =>
          updateSettings({
            direction: settings.direction === "recognition" ? "production" : settings.direction === "production" ? "mixed" : "recognition",
          })
        }
        className="inline-flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-slate-500 hover:bg-slate-100"
      >
        <ArrowLeftRight className="size-4" />
        <span className="hidden sm:inline">
          {settings.direction === "recognition" ? `${language.code.toUpperCase()}→EN` : settings.direction === "production" ? `EN→${language.code.toUpperCase()}` : "Mixed"}
        </span>
      </button>
      {language.has_romanization && <button
        type="button"
        title={language.code === "zh" ? "Pinyin" : "Romanization"}
        aria-label="Toggle romanization"
        onClick={() => updateSettings({ romanization: settings.romanization === "never" ? "after-reveal" : settings.romanization === "after-reveal" ? "always" : "never" })}
        className="grid size-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"
      >
        {settings.romanization === "never" ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>}
    </>
  );

  if (phase === "loading") {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={1} />
        <SessionSkeleton />
      </>
    );
  }

  if (phase === "error") {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={1} />
        <div className="mx-auto max-w-md px-4 pt-24 text-center">
          <p className="text-lg font-bold text-ink">Something went wrong</p>
          <p className="mt-1 text-sm text-slate-500">{error}</p>
          <button type="button" onClick={() => setLoadKey((k) => k + 1)} className={buttonVariants({ className: "mt-6" })}>
            Try again
          </button>
        </div>
      </>
    );
  }

  if (phase === "empty") {
    const hasSeen = [...states.values()].some(
      (r) => r.state !== 0 && (!topic || r.topic_slugs?.includes(topic)) && (!level || r.level_slug === level),
    );
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={1} total={1} />
        <div className="mx-auto flex max-w-md flex-1 flex-col items-center px-4 pt-20 text-center">
          <MoonRabbit className="w-40 animate-pop" />
          <h1 className="mt-5 font-display uppercase text-ink text-4xl leading-none sm:text-5xl">All caught up!</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {nextDueAt && now ? `Your next review is in ${formatInterval(Math.max(0, nextDueAt - now.getTime()))}. ` : ""}
            Resting between reviews is part of the method — spacing is what makes memories last.
          </p>
          <div className="mt-8 grid w-full gap-2">
            <Link href={`/${lang}/study${scopeQuery({ topic, level, extra: 10 })}`} className={buttonVariants({ size: "lg" })}>
              <Sparkles className="size-4" /> Learn 10 new words
            </Link>
            {hasSeen && (
              <Link href={`/${lang}/study${scopeQuery({ topic, level, cram: 1 })}`} className={buttonVariants({ size: "lg", variant: "outline" })}>
                Practice ahead (weakest words first)
              </Link>
            )}
            <Link href={`/${lang}/quiz${scopeQuery({ topic, level, type: "mixed" })}`} className={buttonVariants({ size: "lg", variant: "secondary" })}>
              Take a quick quiz instead
            </Link>
          </div>
        </div>
      </>
    );
  }

  if (phase === "intro") {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={0} total={queue.length} />
        <SessionIntro {...sessionWords(queue)} activity="cards" onStart={start} />
      </>
    );
  }

  if (phase === "done") {
    return (
      <>
        <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={completed} total={completed} />
        <SessionSummary
          lang={lang}
          results={history}
          durationMs={Math.max(0, endedAt - startedAt)}
          dailyGoal={settings.dailyGoal}
          scope={{ topic, level }}
          lessons={lessons}
          lessonTest={lessonTest}
          onContinue={() => setLoadKey((k) => k + 1)}
          exitHref={exitHref}
        />
      </>
    );
  }

  const tone = color(topicBySlug.get(current.card.topic_slugs[0] ?? "")?.color ?? "pink");
  const levelLabel = current.card.level_slug ? levelBySlug.get(current.card.level_slug)?.name : null;
  const topicLabel = !topic && current.card.topic_slugs[0] ? topicBySlug.get(current.card.topic_slugs[0])?.icon ?? null : null;
  const last = history.at(-1);

  return (
    <>
      <SessionTopBar exitHref={exitHref} title={scopeLabel} progress={completed} total={completed + queue.length} right={topBarRight} />
      <div className={cn("mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pt-4", first ? "pb-48" : "pb-40")}>
        <div className="mb-3 flex items-center justify-center gap-3 text-xs font-bold tabular-nums">
          <span className={cn("rounded-full px-2.5 py-1", current.kind === "new" ? "bg-pop-sky text-ink" : "text-slate-600")}>{counts.new} new</span>
          <span className={cn("rounded-full px-2.5 py-1", current.kind === "learning" ? "bg-lemon text-ink" : "text-slate-600")}>
            {counts.learning} learning
          </span>
          <span className={cn("rounded-full px-2.5 py-1", current.kind === "review" ? "bg-leaf text-ink" : "text-slate-600")}>
            {counts.review} review
          </span>
        </div>

        <AnimatePresence mode="popLayout" initial={false} custom={exitDir}>
          <motion.div
            key={current.uid}
            custom={exitDir}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: exitDir * 260, rotate: exitDir * 8, transition: { duration: 0.25 } }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
          >
            <Flashcard
              card={current.card}
              direction={current.dir}
              revealed={revealed}
              onReveal={reveal}
              romanization={settings.romanization}
              tone={tone}
              isNew={current.kind === "new"}
              levelLabel={levelLabel}
              topicLabel={topicLabel}
              onSwipe={(d) => rate(d === "right" ? 3 : 1)}
            />
          </motion.div>
        </AnimatePresence>
        {revealed && <LearnThis card={current.card} links={lessons} className="mt-3 text-center" />}
      </div>

      {/* Bottom dock: answer controls + completed stack */}
      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-canvas via-canvas/95 to-transparent pb-[max(env(safe-area-inset-bottom),12px)] pt-6">
        <div className="mx-auto max-w-xl px-4">
          {!revealed ? (
            <button
              type="button"
              onClick={reveal}
              className={buttonVariants({ size: "xl", className: "w-full" })}
            >
              Show answer <Kbd className="ml-1 border-white/40 bg-transparent text-white">Space</Kbd>
            </button>
          ) : (
            <>
              {first && (
                <p className="mb-2 text-center text-sm font-semibold text-ink">
                  How well did you know it? <span className="font-medium text-slate-600">Missed words just come back sooner.</span>
                </p>
              )}
              <div className="grid grid-cols-4 gap-2">
                {RATINGS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => rate(r.value)}
                    className={cn("flex flex-col items-center rounded-3xl py-2.5 text-ink transition active:scale-95", RATING_STYLE[r.value])}
                  >
                    <span className="text-sm font-bold">{r.label}</span>
                    <span className="text-[11px] font-semibold">{first ? r.hint : intervals ? formatInterval(intervals[r.value]) : "…"}</span>
                    <Kbd className="mt-1 hidden sm:inline-flex">{r.value}</Kbd>
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="mt-3 flex items-center justify-between gap-3">
            {last ? (
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-card px-4 py-2">
                <CheckCircle2 className={cn("size-4 shrink-0", last.rating === 1 ? "text-tomato" : "text-leaf")} />
                <span lang={language.code} className="font-kr truncate text-sm font-bold text-ink">{last.card.term}</span>
                <span className="truncate text-xs text-slate-400">{last.card.meaning}</span>
                <span className="ml-auto shrink-0 text-[11px] font-semibold text-slate-400">Done {completed}</span>
              </div>
            ) : (
              <p className="flex-1 text-center text-[11px] text-slate-400 sm:text-left">
                <span className="hidden sm:inline">
                  <Kbd>Space</Kbd> reveal · <Kbd>1</Kbd>–<Kbd>4</Kbd> rate · <Kbd>R</Kbd> audio · <Kbd>U</Kbd> undo
                </span>
                <span className="sm:hidden">Tap the card to reveal · swipe to rate</span>
              </p>
            )}
            {last && (
              <button
                type="button"
                onClick={undo}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-candy px-4 text-sm font-bold text-ink transition hover:brightness-95"
              >
                <Undo2 className="size-4" /> Undo
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
