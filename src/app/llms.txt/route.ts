import { cacheLife, cacheTag } from "next/cache";
import { CONTENT_TAG, getActiveLanguages } from "@/lib/content";
import { landingHref } from "@/lib/landing";
import { getLessons } from "@/lib/lessons";
import { absolute, SITE_NAME, TAGLINE } from "@/lib/site";

async function text() {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  const languages = await getActiveLanguages();
  return [
    `# ${SITE_NAME}: ${TAGLINE.toLowerCase()}`,
    "",
    `> Free website for learning ${new Intl.ListFormat("en").format(languages.map((l) => l.name))}: short beginner lessons, flashcards with spaced repetition, matching, quizzes, games and exam practice. No account needed.`,
    "",
    `- [All languages](${absolute("/languages")})`,
    ...languages.flatMap((l) => [
      "",
      `## ${l.name}`,
      "",
      `- [Learn ${l.name}](${absolute(landingHref(l))}): overview`,
      `- [${l.name} vocabulary by topic](${absolute(`/${l.code}/topics`)})`,
      `- [${l.name} games](${absolute(`/${l.code}/games`)})`,
      `- [${l.name} vocabulary by level](${absolute(`/${l.code}/levels`)})`,
      ...getLessons(l.code).map((x, i) => `- [Lesson ${i + 1}: ${x.title}](${absolute(`/${l.code}/lessons/${x.slug}`)}): ${x.goal}`),
    ]),
    "",
  ].join("\n");
}

/** A plain list of the site's main pages for AI tools that look for one. Google doesn't use it. */
export async function GET() {
  return new Response(await text(), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
