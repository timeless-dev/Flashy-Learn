import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { errorCode, safeNext } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

// Handles both OAuth (Google) redirects (?code=) and email confirmation links
// (?token_hash=&type=). Afterwards the learner lands back where they were.
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const next = safeNext(url.searchParams.get("next")) ?? "/";
  const redirectTo = new URL(next, url.origin);

  if (!isSupabaseConfigured) return NextResponse.redirect(redirectTo);

  const supabase = await getServerSupabase();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  // A code, not a sentence: the sign-in page puts it into words.
  let error: string | null = null;
  if (code) {
    const res = await supabase.auth.exchangeCodeForSession(code);
    error = res.error && errorCode(res.error);
  } else if (tokenHash && type) {
    const res = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    error = res.error && errorCode(res.error);
  } else {
    error = url.searchParams.get("error_code") ?? url.searchParams.get("error") ?? "unknown";
  }

  if (error) {
    const login = new URL("/login", url.origin);
    login.searchParams.set("error", error);
    if (next !== "/") login.searchParams.set("next", next);
    return NextResponse.redirect(login);
  }
  return NextResponse.redirect(redirectTo);
}
