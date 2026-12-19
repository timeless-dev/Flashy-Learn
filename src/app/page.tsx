import { ArrowRight, Brain, CalendarCheck, Ear, Gauge, Shuffle, Target } from "lucide-react";
import Link from "next/link";
import { MODE_ICONS_CLIENT as MODE_ICONS } from "@/components/dashboard/mode-icons";
import { ContinueCta } from "@/components/landing/continue-cta";
import { HeroCard } from "@/components/landing/hero-card";
import { Logo } from "@/components/nav/logo";
import { color } from "@/lib/colors";
import { getCardCount, getLanguages, getLevels, getTopics } from "@/lib/content";
import { MODES } from "@/lib/modes";
import { cn } from "@/lib/utils";

const SCIENCE = [
  {
    icon: CalendarCheck,
    title: "Spaced repetition",
    body: "Each word comes back just before you'd forget it. The FSRS scheduler learns your memory and needs ~30% fewer reviews than fixed schedules.",
  },
  {
    icon: Brain,
    title: "Active recall",
    body: "You answer before you see the solution. Pulling a word out of memory strengthens it far more than re-reading it.",
  },
  {
    icon: Ear,
    title: "Sound + spelling together",
    body: "Every card has native-style audio and pronunciation, so you learn how a word sounds, not just how it looks.",
  },
  {
    icon: Gauge,
    title: "Desirable difficulty",
    body: "Switch to production mode (English → Korean) or listening quizzes when recognition gets easy. Harder practice, longer memory.",
  },
  {
    icon: Shuffle,
    title: "Interleaving",
    body: "Sessions mix new words with reviews and topics with each other, which trains you to tell similar words apart.",
  },
  {
    icon: Target,
    title: "Small daily goals",
    body: "A short daily goal and a streak build the habit. Fifteen focused minutes every day beats two hours on Sunday.",
  },
];

export default async function Home() {
  const languages = await getLanguages();
  const primary = languages.find((l) => l.is_active) ?? languages[0];
  const [cards, levels, topics] = primary
    ? await Promise.all([getCardCount(primary.code), getLevels(primary.code), getTopics(primary.code)])
    : [0, [], []];

  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1 text-sm font-semibold text-slate-600">
          <a href="#how" className="hidden rounded-xl px-3 py-2 hover:bg-white sm:block">
            How it works
          </a>
          <a href="#languages" className="hidden rounded-xl px-3 py-2 hover:bg-white sm:block">
            Languages
          </a>
          <Link href="/settings" className="rounded-xl px-3 py-2 hover:bg-white">
            Settings
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-16 lg:pb-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-soft ring-1 ring-slate-200/70">
              <span className="text-base">{primary?.flag}</span> {primary?.name} · TOPIK I &amp; II · Free
            </p>
            <h1 className="mt-5 text-4xl font-black leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Learn words that{" "}
              <span className="bg-gradient-to-r from-brand-600 via-fuchsia-500 to-pink-500 bg-clip-text text-transparent">actually stay.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Flashcards, quizzes, listening drills and TOPIK-style mock exams — scheduled by memory science so you review each word at
              exactly the right moment.
            </p>
            <div className="mt-8">
              <ContinueCta languages={languages} />
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-4 gap-4">
              {[
                [cards.toLocaleString(), "words"],
                [levels.length, "levels"],
                [topics.length, "topics"],
                [MODES.length, "study modes"],
              ].map(([v, l]) => (
                <div key={String(l)}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="text-2xl font-extrabold tabular-nums text-ink">{v}</dd>
                  <dd className="text-xs font-medium text-slate-500">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <HeroCard />
        </div>
      </section>

      {/* Science */}
      <section id="how" className="border-y border-slate-200/70 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <p className="text-sm font-bold uppercase tracking-wider text-brand-600">How it works</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Built on how memory works, not on guesswork.</h2>
          <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {SCIENCE.map(({ icon: Icon, title, body }) => (
              <div key={title}>
                <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-bold text-ink">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Modes */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <p className="text-sm font-bold uppercase tracking-wider text-brand-600">Ways to practise</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">One word, many angles.</h2>
        <p className="mt-3 max-w-2xl text-slate-600">
          Pick a topic like food or travel, or an exam level from TOPIK 1 to 6, then study it in whichever way suits your mood.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODES.map((m) => {
            const Icon = MODE_ICONS[m.id];
            const c = color(m.color);
            return (
              <Link
                key={m.id}
                href={primary ? `/${primary.code}` : "/"}
                className="surface group p-5 transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className={cn("grid size-11 place-items-center rounded-2xl", c.soft, c.text)}>
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 font-bold text-ink">{m.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{m.blurb}</p>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{m.science}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Path */}
      {levels.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="surface overflow-hidden p-6 sm:p-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink">Your path to TOPIK</h2>
            <p className="mt-1 text-sm text-slate-600">Start with the alphabet, then climb one level at a time.</p>
            <ol className="mt-8 grid gap-3 sm:grid-cols-4 lg:grid-cols-7">
              <li className="rounded-2xl bg-slate-50 p-4">
                <p className="font-kr text-2xl font-black text-ink">한글</p>
                <p className="mt-1 text-xs font-semibold text-slate-500">Alphabet · 1 day</p>
              </li>
              {levels.map((l) => (
                <li key={l.slug}>
                  <Link href={`/${primary!.code}/levels/${l.slug}`} className="block rounded-2xl bg-slate-50 p-4 transition hover:bg-brand-50">
                    <p className="text-lg font-black text-ink">{l.name}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      {l.tier}
                      {l.cefr ? ` · ${l.cefr}` : ""}
                    </p>
                    {l.target_words ? <p className="mt-2 text-[11px] text-slate-400">~{l.target_words.toLocaleString()} words</p> : null}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Languages */}
      <section id="languages" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-ink">Languages</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {languages.map((l) => {
            const c = color(l.accent);
            const body = (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-3xl">{l.flag}</span>
                  {l.is_active ? (
                    <ArrowRight className="size-5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600" />
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">Coming soon</span>
                  )}
                </div>
                <p className="mt-4 text-lg font-extrabold text-ink">
                  {l.name} <span className={cn("ml-1 text-base font-bold", c.text)}>{l.native_name}</span>
                </p>
                {l.tagline && <p className="mt-1 text-sm leading-relaxed text-slate-500">{l.tagline}</p>}
              </>
            );
            return l.is_active ? (
              <Link key={l.code} href={`/${l.code}`} className={cn("surface group p-5 ring-2 transition hover:shadow-lift", c.ring)}>
                {body}
              </Link>
            ) : (
              <div key={l.code} className="surface p-5 opacity-70">
                {body}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-slate-200/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:px-6">
          <Logo />
          <p>Study a little every day. 조금씩 매일.</p>
        </div>
      </footer>
    </div>
  );
}
