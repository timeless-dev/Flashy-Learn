import type { NextRequest } from "next/server";
import { getHiddenCardIds } from "@/lib/content";

// The ids of words an admin has hidden. Progress screens leave them out, which
// guests need too because their progress never leaves the browser.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/[lang]/hidden">) {
  const { lang } = await ctx.params;
  try {
    const ids = await getHiddenCardIds(lang);
    return Response.json({ ids }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
