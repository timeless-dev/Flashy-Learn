import type { NextRequest } from "next/server";
import { getCardsByIds, getNewCards } from "@/lib/content";

// Builds the raw material for a flashcard session. The client knows the
// learner's progress (device or account); it sends the ids that are due and
// the ids it has already seen, and gets back card content for both lists.

interface Body {
  topic?: string | null;
  level?: string | null;
  dueIds?: string[];
  excludeIds?: string[];
  newLimit?: number;
  ids?: string[]; // explicit list (e.g. "review my mistakes")
}

const MAX_IDS = 20_000;

export async function POST(req: NextRequest, ctx: RouteContext<"/api/[lang]/queue">) {
  const { lang } = await ctx.params;
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const scope = { topic: body.topic ?? null, level: body.level ?? null };
  const newLimit = Math.max(0, Math.min(100, Number(body.newLimit ?? 10)));

  try {
    if (body.ids?.length) {
      const cards = await getCardsByIds(lang, body.ids.slice(0, 200));
      return Response.json({ due: cards, fresh: [] });
    }
    const dueIds = (body.dueIds ?? []).slice(0, 300);
    const excludeIds = (body.excludeIds ?? []).slice(0, MAX_IDS);
    const [dueAll, fresh] = await Promise.all([
      dueIds.length ? getCardsByIds(lang, dueIds) : Promise.resolve([]),
      newLimit > 0 ? getNewCards(lang, scope, excludeIds, newLimit) : Promise.resolve([]),
    ]);
    const due = dueAll.filter(
      (c) => (!scope.topic || c.topic_slugs.includes(scope.topic)) && (!scope.level || c.level_slug === scope.level),
    );
    return Response.json({ due, fresh });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
