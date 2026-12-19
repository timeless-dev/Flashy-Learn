import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { CONTENT_TAG } from "@/lib/content";

// Call after seeding so new content shows up immediately:
//   curl -X POST https://your-site/api/revalidate -H "Authorization: Bearer $REVALIDATE_SECRET"
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  revalidateTag(CONTENT_TAG, "max");
  return Response.json({ revalidated: true, at: new Date().toISOString() });
}
