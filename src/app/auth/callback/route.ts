import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

// Handles both OAuth (Google) redirects (?code=) and email confirmation links
// (?token_hash=&type=). Afterwards the learner lands back where they were.
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const next = url.searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const redirectTo = new URL(safeNext, url.origin);

  if (!isSupabaseConfigured) return NextResponse.redirect(redirectTo);

  const supabase = await getServerSupabase();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let error: string | null = null;
  if (code) {
    const res = await supabase.auth.exchangeCodeForSession(code);
    error = res.error?.message ?? null;
  } else if (tokenHash && type) {
    const res = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    error = res.error?.message ?? null;
  } else {
    error = "Missing auth code";
  }

  if (error) {
    const login = new URL("/login", url.origin);
    login.searchParams.set("error", error);
    return NextResponse.redirect(login);
  }
  return NextResponse.redirect(redirectTo);
}
