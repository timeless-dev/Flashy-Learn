import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { SCRIPT_GUIDES } from "@/components/alphabet/guides";
import { CONTENT_TAG, getActiveLanguages, getLevels, getTopics } from "@/lib/content";
import { landingHref } from "@/lib/landing";
import { getLessons } from "@/lib/lessons";
import { absolute } from "@/lib/site";

/** Every page worth finding. Sessions and personal pages are left out on purpose. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAG);
  const languages = await getActiveLanguages();
  const perLanguage = await Promise.all(
    languages.map(async (l) => {
      const [topics, levels] = await Promise.all([getTopics(l.code), getLevels(l.code)]);
      const lessons = getLessons(l.code);
      return [
        landingHref(l),
        ...(lessons.length ? [`/${l.code}/lessons`, ...lessons.map((x) => `/${l.code}/lessons/${x.slug}`)] : []),
        ...(l.script_name && SCRIPT_GUIDES[l.code] ? [`/${l.code}/alphabet`] : []),
        `/${l.code}/games`,
        `/${l.code}/topics`,
        ...topics.map((t) => `/${l.code}/topics/${t.slug}`),
        `/${l.code}/levels`,
        ...levels.map((x) => `/${l.code}/levels/${x.slug}`),
      ];
    }),
  );
  return ["/", "/languages", ...perLanguage.flat()].map((path) => ({ url: absolute(path) }));
}
