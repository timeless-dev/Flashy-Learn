import { ArrowRight, Brain, Ear, Undo2 } from "lucide-react";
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
import { LessonTaster } from "@/components/landing/lesson-taster";
import { MatchTaster } from "@/components/landing/match-taster";
import { MemoryTeaser } from "@/components/landing/memory-teaser";
import { WordSticker } from "@/components/landing/play-area";
import { TasterLanguages, Tasters } from "@/components/landing/tasters";
import { buttonVariants } from "@/components/ui/button";
import { color } from "@/lib/colors";
import { getCardCount, getExams, getLanguages } from "@/lib/content";
import { landingHref } from "@/lib/landing";
import { GAMES, MODES } from "@/lib/modes";
import type { Language } from "@/lib/types";
import { JsonLd } from "@/components/json-ld";
import { Octopus, OctopusWithCards } from "@/components/art/octopus";
import { getLessons, getLessonWords } from "@/lib/lessons";
import { lessonTaster } from "@/lib/lessons/taster";
import { pageMeta, siteGraph } from "@/lib/seo";
import { OFFER, SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";

// Poster lettering for the Japanese and Chinese greetings. Only this page needs it.
const cjkDisplay = Dela_Gothic_One({ variable: "--font-cjk-display", weight: "400", display: "swap", preload: false });

export const metadata: Metadata = pageMeta({
  title: "Learn Korean, Japanese, Chinese, Spanish or German free",
  description: "Learn with free beginner lessons, remember with flashcards and play with the words you know, in five languages. Quizzes and exam practice too. No account needed.",
  path: "/",
});

const STEPS = [
  { title: "Get a card", body: "Words you get right in a lesson become flashcards by themselves. Or pick your own, by topic or exam level.", look: "bg-lemon -rotate-1" },
  { title: "Pull it back", body: "Say the answer before you flip. Then tell Wordopus how hard it was: again, hard, good or easy.", look: "bg-cream rotate-1" },
  { title: "See it in time", body: "Easy words wait for weeks. Tricky ones return within minutes. You only review what is about to slip.", look: "bg-candy -rotate-1" },
];

const SCIENCE = [
  { icon: Brain, title: "You answer first", body: "Pulling a word out of memory strengthens it far more than reading it again.", look: "bg-lemon -rotate-1" },
  { icon: Ear, title: "You hear every word", body: "Sound, spelling and meaning are learned together, so listening doesn’t lag behind reading.", look: "bg-leaf rotate-1" },
  { icon: Undo2, title: "Mistakes lead somewhere", body: "Miss a word in a quiz or a game, and you’re shown the lesson that teaches it, if there is one.", look: "bg-candy -rotate-1" },
];

/** Lessons, flashcards and games have their own sections; these are the other ways to practise. */
const TESTS = MODES.filter((m) => m.id !== "flashcards" && !GAMES.includes(m.id));

const list = (names: string[]) => new Intl.ListFormat("en-GB", { type: "conjunction" }).format(names);

/** Short answers for someone, or an AI assistant, who has never heard of the site. */
function about(open: Language[]): [question: string, answer: string][] {
  const lessons = open.reduce((n, l) => n + getLessons(l.code).length, 0);
  return [
    ["What do I get?", `${SITE_NAME} is a website for learning a new language in three ways. Short lessons teach you words and how to use them, flashcards bring them back in time, and games make you quick with them. Match pairs and Memory are ready to play, and more games are on the way. Quizzes and exam practice show what stuck.`],
    ["Which languages can I learn?", `${list(open.map((l) => l.name))}, with ${lessons} beginner lessons in total and word lists by topic and by level.`],
    ["Is it free?", "Yes, and you can start without an account. Your progress is saved in your browser. A free account keeps it on all your devices."],
    ["How do the flashcards help?", `After each card you say how hard it was. ${SITE_NAME} uses that to choose when you see it again, so easy words wait and tricky ones come back sooner.`],
    ["Why an octopus?", "Its arms are covered in suckers, so whatever it picks up tends to stay picked up. We want your new words to do the same."],
  ];
}

/** `half` is for a card that shares its row with another one on wide screens. */
async function OpenLanguage({ language, half }: { language: Language; half: boolean }) {
  const [cards, exams] = await Promise.all([getCardCount(language.code), getExams(language.code)]);
  const Art = FRIENDS[language.code]?.Art;
  const lessons = getLessons(language.code).length;
  const facts = [
    lessons > 0 && `${lessons} beginner lessons`,
    `${cards.toLocaleString("en-US")} cards`,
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

/** The first lesson of each language, to try on this page. A language whose words can't be shown is left out. */
async function getTasters(open: Language[]) {
  const all = await Promise.all(
    open.map(async (l) => {
      const lesson = getLessons(l.code)[0];
      return lesson && lessonTaster(l, lesson, await getLessonWords(l.code, [lesson.slug]));
    }),
  );
  return all.filter((t) => t && t.words.length > 1);
}

export default async function Home() {
  const languages = await getLanguages();
  const open = languages.filter((l) => l.is_active);
  const later = languages.filter((l) => !l.is_active);
  const tasters = await getTasters(open);
  const friends = languages.flatMap((l) => (FRIENDS[l.code] ? [{ l, f: FRIENDS[l.code] }] : []));
  // Four greetings are cards in the opening poster; a fifth sits on the headline.
  const fifth = friends[4];
  const cta = <ContinueCta languages={open} pickHref="#languages" />;

  const page = (
    <div className={cjkDisplay.variable}>
      <JsonLd graph={siteGraph(open.map((l) => l.name))} />
      <LandingPage
        nav={[
          ["#languages", "Languages"],
          ...(tasters.length ? [["#learn", "Learn"] as [string, string]] : []),
          ["#remember", "Remember"],
          ["#play", "Play"],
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
            // narrower than the hero allows, or it slips under the cards beside it
            <span className="mx-auto block max-w-96">{`Learn ${list(open.map((l) => l.name))} with short lessons, remember it with flashcards and play with the words you know.`}</span>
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

        {tasters.length > 0 && (
          <section id="learn" className="poster bg-pop-sky px-4 py-14 text-ink sm:px-10 sm:py-20 lg:px-16">
            <div className="mx-auto max-w-6xl">
              <h2 className="font-display text-center text-[clamp(4.2rem,18vw,11rem)] uppercase leading-[0.86]">Learn it</h2>
              <p className="mx-auto mt-6 max-w-lg text-balance text-center text-lg font-medium leading-snug">
                New to the language? Start here. Short lessons teach you a few words, one simple rule and how people really use them. Try a piece of the first one.
              </p>
              <TasterLanguages className="mb-8 mt-7 justify-center" />
              <LessonTaster />
            </div>
          </section>
        )}

        <section id="remember" className="poster bg-leaf px-4 py-14 sm:px-10 sm:py-20 lg:px-16">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div className="text-center lg:text-left">
              <h2 className="font-display text-[clamp(3.6rem,15vw,9rem)] uppercase leading-[0.86] lg:text-[clamp(5rem,8.4vw,9rem)]">Remember it</h2>
              <p className="mx-auto mt-6 max-w-md text-lg font-medium leading-snug lg:mx-0">
                A new word starts slipping the moment you learn it. Flashcards catch it before it fades. Move through the month, review when it blurs, and see how much slower it fades after that.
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

        <section id="play" className="poster bg-lemon px-4 py-14 text-ink sm:px-10 sm:py-20 lg:px-16">
          <div className="mx-auto max-w-6xl">
            <h2 className="font-display text-center text-[clamp(3.6rem,15vw,10rem)] uppercase leading-[0.86]">Play with it</h2>
            <p className="mx-auto mt-6 max-w-lg text-balance text-center text-lg font-medium leading-snug">
              Games make you quick with the words you know. Here’s one to play right now, with the words from the lesson above.
            </p>
            {tasters.length > 0 && <TasterLanguages className="mt-7 justify-center" />}
            <ul className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {tasters.length > 0 && (
                <li>
                  <MatchTaster />
                </li>
              )}
              {tasters.length > 0 && (
                <li>
                  <MemoryTeaser />
                </li>
              )}
              <li className="flex items-center justify-between gap-4 overflow-hidden rounded-[2rem] border-4 border-dashed border-ink/30 px-5 pt-5 sm:px-8 lg:col-span-2">
                <div className="pb-5">
                  <h3 className="font-display text-balance text-3xl uppercase leading-[0.92] sm:text-5xl">More games on the way</h3>
                  <p className="mt-2 font-medium leading-snug">New ones will turn up here as soon as they’re ready to play.</p>
                </div>
                <Octopus className="-mb-4 w-24 shrink-0 self-end sm:w-32" />
              </li>
            </ul>
          </div>
        </section>

        <section id="test" className="px-3 py-10 text-center sm:px-6 sm:py-14">
          <h2 className="font-display text-balance text-4xl uppercase leading-[0.92] sm:text-6xl">Then see what stuck</h2>
          <p className="mx-auto mt-4 max-w-lg text-balance text-lg font-medium leading-snug">Quizzes ask about each word in a new way, and exam practice shows how you’d do on the real test.</p>
          <ul className="mx-auto mt-7 flex max-w-5xl flex-wrap justify-center gap-2.5 sm:gap-3">
            {TESTS.map((m) => {
              const Icon = MODE_ICONS[m.id];
              return (
                <li key={m.id} className={cn("flex items-center gap-2.5 rounded-full px-5 py-3 font-bold text-ink", color(m.color).pop)}>
                  <Icon className="size-5" strokeWidth={2.25} /> {m.title}
                </li>
              );
            })}
          </ul>
        </section>

        <section id="why" className="poster bg-ink px-5 py-14 text-cream sm:px-10 sm:py-20">
          <h2 className="font-display text-center text-[clamp(3.6rem,16vw,11rem)] uppercase leading-[0.86]">Why it sticks</h2>
          <div className="mx-auto mt-12 grid max-w-6xl gap-5 lg:grid-cols-3">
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
  return <Tasters tasters={tasters}>{page}</Tasters>;
}
