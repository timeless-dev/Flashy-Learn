import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { CONTENT_TAG } from "@/lib/content";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getTokenSupabase } from "@/lib/supabase/server";

// The admin panel calls this after saving, so the next visitor sees the change.
// The database says whether the access token belongs to an admin.
export async function POST(req: NextRequest) {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  const { data } = token && isSupabaseConfigured ? await getTokenSupabase(token).rpc("is_admin") : { data: false };
  if (data !== true) return Response.json({ error: "Unauthorized" }, { status: 401 });
  revalidateTag(CONTENT_TAG, { expire: 0 });
  return Response.json({ refreshed: true }, { headers: { "Cache-Control": "no-store" } });
}
