import type { NextRequest } from "next/server";
import { getRandomQuestions } from "@/lib/content";
import type { QuestionKind } from "@/lib/types";

const KINDS: QuestionKind[] = ["vocabulary", "grammar", "reading", "listening"];

export async function GET(req: NextRequest, ctx: RouteContext<"/api/[lang]/questions">) {
  const { lang } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const level = sp.get("level") || null;
  const kindParam = sp.get("kind");
  const kind = KINDS.includes(kindParam as QuestionKind) ? (kindParam as QuestionKind) : null;
  const count = Math.max(1, Math.min(50, Number(sp.get("count") ?? 10)));
  try {
    const questions = await getRandomQuestions(lang, { level, kind }, count);
    return Response.json({ questions });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
