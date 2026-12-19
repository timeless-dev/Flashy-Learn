import { DemoBanner } from "@/components/demo-banner";
import { AppHeader, MobileNav } from "@/components/nav/app-header";
import { getLanguages } from "@/lib/content";

// The current language comes from <LanguageProvider> (set by the [lang] layout),
// so this layout reads no URL data and stays in the shared App Shell.
export default async function MainLayout({ children }: LayoutProps<"/[lang]">) {
  const languages = await getLanguages();
  return (
    <div className="flex min-h-dvh flex-col">
      <DemoBanner />
      <AppHeader languages={languages} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-16 lg:pt-8">{children}</main>
      <MobileNav />
    </div>
  );
}
