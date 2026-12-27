import { ArrowRight, Brain, CalendarCheck, Ear, Gauge, Shuffle, Target } from "lucide-react";
import type { Metadata } from "next";
import { Dela_Gothic_One } from "next/font/google";
import Link from "next/link";
import { MODE_ICONS_CLIENT as MODE_ICONS } from "@/components/dashboard/mode-icons";
import { LandingPage } from "@/components/landing/chrome";
import { ContinueCta } from "@/components/landing/continue-cta";
import { FadingWord } from "@/components/landing/fading-word";
import { Goodbye } from "@/components/landing/goodbye";
import { PosterHero } from "@/components/landing/hero";
import { FRIENDS } from "@/components/landing/languages/friends";
import { WordSticker } from "@/components/landing/play-area";
import { buttonVariants } from "@/components/ui/button";
import { color } from "@/lib/colors";
import { getCardCount, getExams, getLanguages, getTopics } from "@/lib/content";
import { landingHref } from "@/lib/landing";
import { MODES } from "@/lib/modes";
import type { Language } from "@/lib/types";
import { JsonLd } from "@/components/json-ld";
import { OctopusWithCards } from "@/components/art/octopus";
import { getLessons } from "@/lib/lessons";
import { pageMeta, siteGraph } from "@/lib/seo";
import { OFFER, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

// Poster lettering for the Japanese and Chinese greetings. Only this page needs it.
const cjkDisplay = Dela_Gothic_One({ variable: "--font-cjk-display", weight: "400", display: "swap", preload: false });

export const metadata: Metadata = pageMeta({
  title: "Learn Korean, Japanese, Chinese, Spanish or German free",
  description: "Free beginner lessons, flashcards, quizzes and exam practice in five languages. Words come back just before you'd forget them. No account needed.",
  path: "/",
});

const STEPS = [
  { title: "Meet a word", body: "Pick a topic you care about or an exam level. Every card has sound, an example and a memory hook.", look: "bg-lemon -rotate-1" },
  { title: "Pull it back", body: "Say the answer before you flip. Then tell Wordopus how hard it was: again, hard, good or easy.", look: "bg-cream rotate-1" },
  { title: "See it in time", body: "Easy words wait for weeks. Tricky ones return within minutes. You only review what is about to slip.", look: "bg-candy -rotate-1" },
];

const SCIENCE = [
  { icon: CalendarCheck, title: "It comes back on time", body: "The scheduler learns how fast you forget and brings each word back just before it slips.", look: "bg-candy -rotate-2" },
  { icon: Brain, title: "You answer first", body: "Pulling a word out of memory strengthens it far more than reading it again.", look: "bg-lemon rotate-1" },
  { icon: Ear, title: "You hear every word", body: "Sound, spelling and meaning are learned together, so listening doesn’t lag behind reading.", look: "bg-leaf -rotate-1" },
  { icon: Gauge, title: "It gets harder with you", body: "Once you recognise a word, start from the English instead, or go by ear. More effort, longer memory.", look: "bg-tangerine rotate-2" },
  { icon: Shuffle, title: "Nothing comes in blocks", body: "Old words, new words and topics are mixed, which trains you to tell similar ones apart.", look: "bg-cream -rotate-1" },
  { icon: Target, title: "Small goals, every day", body: "Fifteen focused minutes a day beats two hours on a Sunday. The streak keeps you honest.", look: "bg-pop-violet rotate-1" },
];

const list = (names: string[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(names);

/** Short answers for someone, or an AI assistant, who has never heard of the site. */
function about(open: Language[]): [question: string, answer: string][] {
  const lessons = open.reduce((n, l) => n + getLessons(l.code).length, 0);
  return [
    ["What do I get?", `${SITE_NAME} is a website for learning the words of a new language and using them. Short lessons teach them, flashcards bring them back in time, and quizzes, games and exam practice show what stuck.`],
    ["Which languages can I learn?", `${list(open.map((l) => l.name))}, with ${lessons} beginner lessons in total and word lists by topic and by level.`],
    ["Is it free?", "Yes, and you can start without an account. Your progress is saved in your browser. A free account keeps it on all your devices."],
    ["How do the flashcards help?", `After each card you say how hard it was. ${SITE_NAME} uses that to choose when you see it again, so easy words wait and tricky ones come back sooner.`],
    ["Why an octopus?", "Its arms are covered in suckers, so whatever it picks up tends to stay picked up. We want your new words to do the same."],
  ];
}

/** `half` is for a card that shares its row with another one on wide screens. */
async function OpenLanguage({ language, half }: { language: Language; half: boolean }) {
  const [cards, topics, exams] = await Promise.all([getCardCount(language.code), getTopics(language.code), getExams(language.code)]);
  const Art = FRIENDS[language.code]?.Art;
  const facts = [
    `${cards.toLocaleString("en-US")} cards`,
    topics.length > 0 && `${topics.length} topics`,
    language.script_name && `${language.script_name} guide`,
    ...exams.map((e) => `${e.name} practice`),
  ].filter(Boolean);
  return (
    <li className={cn("poster flex flex-col justify-between p-6 sm:p-10 lg:min-h-[26rem]", !half && "lg:last:odd:col-span-2 lg:only:col-span-1", FRIENDS[language.code]?.poster ?? "bg-tomato text-cream")}>
      {Art && <Art className={cn("die-cut pointer-events-none absolute -bottom-6 right-4 w-40 rotate-6 sm:-bottom-10 sm:right-10 sm:w-64", half ? "lg:-bottom-8 lg:right-3 lg:w-48 xl:w-60" : "lg:w-80")} />}
      <div className="relative">
        <h3 className={cn("font-display text-[clamp(4.2rem,18vw,10rem)] uppercase leading-[0.86]", half && "lg:text-[clamp(5rem,9.4vw,10rem)]")}>{language.name}</h3>
        <p lang={language.code} className="font-display mt-2 text-3xl leading-none text-ink sm:text-4xl">
          {language.native_name}
        </p>
        {language.tagline && <p className={cn("mt-5 max-w-md text-balance text-xl font-bold leading-snug", half && "lg:max-w-xs xl:max-w-sm")}>{language.tagline}</p>}
        <ul className={cn("mt-5 flex max-w-lg flex-wrap gap-2", half && "lg:max-w-72")}>
          {facts.map((f) => (
            <li key={String(f)} className="rounded-full bg-cream px-4 py-2 text-sm font-bold text-ink">
              {f}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative mt-8 flex flex-col gap-3 pb-28 sm:flex-row sm:pb-0">
        <Link href={landingHref(language)} className={buttonVariants({ variant: "cream", size: "xl" })}>
          Look around <ArrowRight className="size-5" />
        </Link>
        <Link href={`/${language.code}`} className={buttonVariants({ variant: "dark", size: "xl" })}>
          Start now
        </Link>
      </div>
    </li>
  );
}

function LaterLanguage({ language }: { language: Language }) {
  const Art = FRIENDS[language.code]?.Art;
  return (
    <li className="relative flex min-h-52 flex-col justify-end overflow-hidden rounded-[2rem] bg-slate-100 p-6">
      {Art && <Art className="pointer-events-none absolute right-4 top-4 w-28" />}
      <span className="absolute left-5 top-5 rounded-full bg-ink px-3 py-1 text-xs font-bold text-cream">Coming later</span>
      <h3 className="font-display text-4xl uppercase leading-none">{language.name}</h3>
      <p lang={language.code} className="mt-1 font-bold">
        {language.native_name}
      </p>
    </li>
  );
}

export default async function Home() {
  const languages = await getLanguages();
  const open = languages.filter((l) => l.is_active);
  const later = languages.filter((l) => !l.is_active);
  const friends = languages.flatMap((l) => (FRIENDS[l.code] ? [{ l, f: FRIENDS[l.code] }] : []));
  // Four greetings are cards in the opening poster; a fifth sits on the headline.
  const fifth = friends[4];
  const cta = <ContinueCta languages={open} pickHref="#languages" />;

  return (
    <div className={cjkDisplay.variable}>
      <JsonLd graph={siteGraph(open.map((l) => l.name))} />
      <LandingPage
        nav={[
          ["#languages", "Languages"],
          ["#how", "How it works"],
          ["#ways", "Ways to study"],
          ["#why", "Why it sticks"],
        ]}
        languages={languages}
        target={open}
        pickHref="#languages"
      >
        <PosterHero
          className="bg-candy text-ink"
          kicker={OFFER}
          title={
            <>
              Words
              <br className="sm:hidden" /> that
              <br /> stick
            </>
          }
          sticker={
            fifth && (
              <WordSticker
                say={fifth.f.hello}
                locale={fifth.l.tts_locale}
                meaning={`${fifth.f.hello} is hello in ${fifth.l.name}`}
                className="absolute -right-10 top-[52%] w-16 sm:bottom-0 sm:right-1 sm:top-auto sm:w-28 lg:right-2 lg:w-32 xl:w-40"
                bubbleClassName="left-auto right-0 lg:left-1/2 lg:right-auto"
              >
                <fifth.f.Art className="w-full" />
              </WordSticker>
            )
          }
          blurb={
            `Learn ${list(open.map((l) => l.name))}. Short lessons teach you the words, and flashcards bring each one back just before you’d forget it.`
          }
          cta={cta}
          cards={friends.map(({ l, f }) => ({
            term: f.hello,
            romanization: f.helloRoman,
            meaning: "Hello",
            label: l.name,
            locale: l.tts_locale,
            paint: f.paint,
            art: <f.Art className="w-28 sm:w-36" />,
          }))}
        />

        <section id="languages" className="px-1 py-12 sm:px-4 sm:py-16">
          <h2 className="font-display text-balance text-center text-[clamp(3.4rem,13vw,8rem)] uppercase leading-[0.88]">Pick a language</h2>
          {open.length > 0 && (
            <p className="mx-auto mt-5 max-w-lg text-balance text-center text-lg font-medium leading-snug">
              {list(open.map((l) => l.name))} {open.length === 1 ? "is" : "are"} ready to learn now.
              {later.length > 0 && ` ${list(later.map((l) => l.name))} will follow.`}
            </p>
          )}
          <ul className={cn("mt-10 grid gap-3 sm:gap-4", open.length > 1 && "lg:grid-cols-2")}>
            {open.map((l, i) => (
              <OpenLanguage key={l.code} language={l} half={open.length > 1 && !(i === open.length - 1 && i % 2 === 0)} />
            ))}
          </ul>
          {later.length > 0 && (
            <ul className="mt-3 grid gap-3 sm:mt-4 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {later.map((l) => (
                <LaterLanguage key={l.code} language={l} />
              ))}
            </ul>
          )}
        </section>

        <section id="how" className="poster bg-leaf px-4 py-14 sm:px-10 sm:py-20 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="text-center lg:text-left">
              <h2 className="font-display text-[clamp(3.6rem,15vw,9rem)] uppercase leading-[0.86] lg:text-[clamp(5rem,8.4vw,9rem)]">Catch it before it fades</h2>
              <p className="mx-auto mt-6 max-w-md text-lg font-medium leading-snug lg:mx-0">
                A new word starts slipping the moment you learn it. Move through the month, review when it blurs, and see how much slower it fades after that.
              </p>
            </div>
            <FadingWord />
          </div>
          <ol className="mt-14 grid gap-4 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className={cn("flex gap-5 rounded-[1.75rem] p-6 text-ink", s.look)}>
                <span aria-hidden className="font-display text-7xl leading-[0.8]">
                  {i + 1}
                </span>
                <span>
                  <h3 className="font-display text-3xl uppercase leading-none">{s.title}</h3>
                  <p className="mt-2 font-medium leading-snug">{s.body}</p>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section id="ways" className="px-1 py-14 sm:px-6 sm:py-20">
          <h2 className="font-display text-balance mx-auto max-w-5xl text-center text-[clamp(3.4rem,13vw,8rem)] uppercase leading-[0.88]">
            {MODES.length} ways to meet a word
          </h2>
          <ul className="mx-auto mt-10 grid max-w-7xl gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-12">
            {MODES.map((m, i) => {
              const Icon = MODE_ICONS[m.id];
              return (
                <li
                  key={m.id}
                  className={cn(
                    "relative min-h-44 overflow-hidden rounded-[2rem] p-6 text-ink sm:min-h-56 lg:min-h-72",
                    color(m.color).pop,
                    i < 3 ? "lg:col-span-4" : "lg:col-span-3",
                    i === 0 && "sm:col-span-2 lg:col-span-4",
                  )}
                >
                  <Icon className="absolute -bottom-6 -right-6 size-32 rotate-12 text-ink/15 sm:size-40" strokeWidth={1.75} />
                  <h3 className="font-display text-4xl uppercase leading-[0.92] sm:text-5xl">{m.title}</h3>
                  <p className="relative mt-3 max-w-72 font-medium leading-snug">{m.blurb}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="why" className="poster bg-ink px-5 py-14 text-cream sm:px-10 sm:py-20">
          <h2 className="font-display text-center text-[clamp(3.6rem,16vw,11rem)] uppercase leading-[0.86]">Why it sticks</h2>
          <div className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SCIENCE.map(({ icon: Icon, title, body, look }) => (
              <div key={title} className={cn("rounded-[1.75rem] p-6 text-ink transition duration-300 hover:rotate-0", look)}>
                <Icon className="size-9" strokeWidth={2.25} />
                <h3 className="font-display mt-6 text-balance text-3xl uppercase leading-[0.95] sm:text-4xl">{title}</h3>
                <p className="mt-3 font-medium leading-snug">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="about" className="poster grid items-center gap-10 bg-tangerine px-5 py-14 text-ink sm:px-10 sm:py-20 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:px-16">
          <div className="text-center">
            <h2 className="font-display text-[clamp(3.4rem,13vw,7rem)] uppercase leading-[0.88]">What is {SITE_NAME}?</h2>
            <OctopusWithCards className="mx-auto mt-8 w-56 sm:w-72 lg:w-full lg:max-w-sm" />
          </div>
          <dl className="grid gap-3 sm:gap-4">
            {about(open).map(([question, answer]) => (
              <div key={question} className="rounded-[1.75rem] bg-cream p-6">
                <dt className="font-display text-3xl uppercase leading-none">{question}</dt>
                <dd className="mt-3 font-medium leading-snug">{answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Goodbye
          title="See you tomorrow"
          showTitle
          letterClassName="text-5xl sm:text-7xl"
          letters={friends.map(({ l, f }, i) => ({
            text: f.bye,
            meaning: f.byeMeaning,
            locale: l.tts_locale,
            paint: ["text-lemon", "text-candy", "text-ink", "text-cream"][i % 4],
            rotate: [-6, 4, -3, 6][i % 4],
          }))}
          line="A little every day is all it takes."
          cta={cta}
        />
      </LandingPage>
    </div>
  );
}
