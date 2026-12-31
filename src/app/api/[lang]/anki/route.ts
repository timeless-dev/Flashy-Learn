import type { NextRequest } from "next/server";
import { ankiDeck } from "@/lib/anki";
import { getFullDeck, getLanguage, getTopic } from "@/lib/content";
import { landingSlug } from "@/lib/landing";

// A topic as a deck for Anki: /api/ko/anki?topic=food

export async function GET(req: NextRequest, ctx: RouteContext<"/api/[lang]/anki">) {
  const { lang } = await ctx.params;
  const slug = req.nextUrl.searchParams.get("topic") ?? "";
  try {
    const [language, topic] = await Promise.all([getLanguage(lang), getTopic(lang, slug)]);
    if (!language?.is_active || !topic) return new Response("We couldn’t find that topic.", { status: 404 });
    const deck = ankiDeck(language, topic, await getFullDeck(lang, { topic: slug }));
    return new Response(new Uint8Array(deck), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="wordopus-${landingSlug(language)}-${slug}.apkg"`,
        // Short, because a word edited in the admin panel should look the same everywhere within minutes.
        "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (e) {
    console.error("Anki export", e);
    return new Response("The deck couldn’t be made. Please go back and try again.", { status: 500 });
  }
}
