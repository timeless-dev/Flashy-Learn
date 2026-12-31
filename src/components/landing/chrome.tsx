import Link from "next/link";
import type { Language } from "@/lib/types";
import { landingHref } from "@/lib/landing";
import { TAGLINE } from "@/lib/site";
import { cn } from "@/lib/utils";
import { FeedbackButton } from "../feedback-button";
import { Logo } from "../nav/logo";
import { AccountLinks } from "./account-links";

/** Page frame shared by the Wordopus page and every language page. */
export function LandingPage({
  nav,
  languages,
  target,
  pickHref,
  study,
  className,
  children,
}: {
  nav: [href: string, label: string][];
  /** All languages, for the footer. */
  languages: Language[];
  /** Languages the arrow in the header may lead to, for someone who is signed in. */
  target: Language[];
  pickHref?: string;
  /** Code of the language the whole page is about: it picks the fonts (see globals.css). */
  study?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const active = languages.filter((l) => l.is_active);
  return (
    // The outermost element of a page needs a box of its own: Next scrolls to it when the page opens.
    <div data-study={study} className={cn("mx-auto flex min-h-screen max-w-[100rem] flex-col gap-3 p-3 sm:gap-4 sm:p-5", className)}>
      <header className="sticky top-3 z-40 flex h-16 items-center justify-between rounded-[1.5rem] bg-tomato pl-5 pr-2.5 text-cream sm:top-4">
        <Logo />
        <nav className="font-display hidden items-center gap-8 text-xl uppercase leading-none lg:flex" aria-label="Main">
          {nav.map(([href, label]) =>
            href.startsWith("#") ? (
              <a key={href} href={href} className="transition hover:text-ink">
                {label}
              </a>
            ) : (
              <Link key={href} href={href} className="transition hover:text-ink">
                {label}
              </Link>
            ),
          )}
        </nav>
        <AccountLinks languages={target} pickHref={pickHref} />
      </header>
      <main className="contents">{children}</main>
      <footer className="flex flex-wrap items-center justify-between gap-4 px-4 pb-24 pt-6">
        <div>
          <Logo />
          <p className="mt-1 text-sm font-bold">{TAGLINE}.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold" aria-label="Footer">
          <Link href="/languages" className="hover:text-brand-600">
            All languages
          </Link>
          {active.map((l) => (
            <Link key={l.code} href={landingHref(l)} className="hover:text-brand-600">
              {l.name}
            </Link>
          ))}
          <Link href="/settings" className="hover:text-brand-600">
            Settings
          </Link>
          <Link href="/login" className="hover:text-brand-600">
            Sign in
          </Link>
        </nav>
      </footer>
      <FeedbackButton />
    </div>
  );
}
