import type { NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getPublicSupabase, getTokenSupabase } from "@/lib/supabase/server";
import { deviceOf, isBot, languageOf, needsConsent, sourceOf } from "@/lib/visits";

// Counts one opened page. Stored: a random id, country, kind of device, language
// and the name of the site the visitor came from. Never the IP address, the
// account or the full browser description.
//   ask    → show the notice first, nothing was stored
//   create → make an id and send it, nothing was stored
//   done   → counted, or not worth counting

interface Body {
  id?: unknown;
  agreed?: unknown;
  path?: unknown;
  referrer?: unknown;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const answer = (next: "ask" | "create" | "done") => Response.json({ next }, { headers: { "Cache-Control": "no-store" } });

export async function POST(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  if (!isSupabaseConfigured || isBot(ua)) return answer("done");
  let body: Body;
  try {
    body = ((await req.json()) as Body | null) ?? {};
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const country = req.headers.get("x-vercel-ip-country");
  if (body.agreed !== true && needsConsent(country)) return answer("ask");
  if (typeof body.id !== "string" || !UUID.test(body.id)) return answer("create");

  // The access token only lets the database recognise an admin's browser and leave it out.
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  const db = token ? getTokenSupabase(token) : getPublicSupabase();
  const { error } = await db.rpc("record_visit", {
    p_visitor: body.id,
    p_lang: languageOf(typeof body.path === "string" ? body.path : ""),
    p_country: country,
    p_device: deviceOf(ua),
    p_source: sourceOf(typeof body.referrer === "string" ? body.referrer : "", req.headers.get("host") ?? ""),
  });
  // PGRST202: the admin migration hasn't been run on this project yet.
  if (error && error.code !== "PGRST202") console.error(`Couldn't count a visit: ${error.message}`);
  return answer("done");
}
