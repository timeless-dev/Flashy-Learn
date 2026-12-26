import type { NextRequest } from "next/server";
import { getCardDetails } from "@/lib/content";

// Examples, notes and pronunciation for the words around an opened row of a
// word list. The list always asks for the same groups of ids, so the CDN can
// answer most requests: /api/ko/cards?ids=a,b,c

const MAX_IDS = 50;

export async function GET(req: NextRequest, ctx: RouteContext<"/api/[lang]/cards">) {
  const { lang } = await ctx.params;
  const ids = [...new Set(req.nextUrl.searchParams.get("ids")?.split(",").filter(Boolean))];
  if (!ids.length || ids.length > MAX_IDS) {
    return Response.json({ error: `Send 1 to ${MAX_IDS} ids` }, { status: 400 });
  }
  try {
    const cards = await getCardDetails(lang, ids);
    // Short, because a word edited in the admin panel should look the same everywhere within minutes.
    const cache = cards.length === ids.length ? "public, max-age=300, s-maxage=300, stale-while-revalidate=600" : "no-store";
    return Response.json({ cards }, { headers: { "Cache-Control": cache } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
