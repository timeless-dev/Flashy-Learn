import type { NextRequest } from "next/server";
import { getCardsByIds, getRandomCards } from "@/lib/content";

// Random cards for quizzes and the match game, plus a wider pool used to
// build plausible wrong answers (distractors) from the same topic/level.

export async function GET(req: NextRequest, ctx: RouteContext<"/api/[lang]/practice">) {
  const { lang } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const topic = sp.get("topic");
  const level = sp.get("level");
  const ids = sp.get("ids")?.split(",").filter(Boolean) ?? [];
  const count = Math.max(1, Math.min(50, Number(sp.get("count") ?? 10)));
  const poolSize = Math.max(count, Math.min(200, Number(sp.get("pool") ?? 60)));

  try {
    const scope = { topic, level };
    const [items, pool] = await Promise.all([
      ids.length ? getCardsByIds(lang, ids.slice(0, 50)) : getRandomCards(lang, scope, count),
      getRandomCards(lang, scope, poolSize),
    ]);
    // Small scopes make weak distractors, so top up from the whole language.
    let fullPool = pool;
    if (pool.length < 12) {
      const extra = await getRandomCards(lang, {}, 60);
      const seen = new Set(pool.map((c) => c.id));
      fullPool = [...pool, ...extra.filter((c) => !seen.has(c.id))];
    }
    return Response.json({ items, pool: fullPool });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
