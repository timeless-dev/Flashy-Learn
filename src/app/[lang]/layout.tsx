import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LanguageProvider } from "@/components/language-context";
import { getActiveLanguages, getLanguage } from "@/lib/content";

// The language decides everything below it (and unknown codes 404), so this
// segment needs the URL param up front. Pages below are validated on their own.
export const instant = false;

export async function generateStaticParams() {
  const langs = await getActiveLanguages();
  // Cache Components needs at least one param to validate the route at build time.
  return langs.length ? langs.map((l) => ({ lang: l.code })) : [{ lang: "ko" }];
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const language = await getLanguage(lang);
  if (!language) return {};
  return {
    title: { default: `Learn ${language.name}`, template: `%s · ${language.name} · Wordopus` },
    description: language.tagline ?? undefined,
  };
}

export default async function LanguageLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const language = await getLanguage(lang);
  if (!language || !language.is_active) notFound();
  return <LanguageProvider language={language}>{children}</LanguageProvider>;
}
