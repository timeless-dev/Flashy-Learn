/** Where to go after signing in. Only paths on this site: "//" and "/\" would lead to another one. */
export function safeNext(raw: string | null): string | null {
  return raw && /^\/(?![/\\])/.test(raw) ? raw : null;
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Check them, or get a sign-in link by email instead.",
  user_already_exists: "You already have an account with this email. Enter your password to sign in.",
  email_not_confirmed: "One step left: open the link we emailed you to confirm your address.",
  weak_password: "Please choose a longer password that is harder to guess.",
  email_address_invalid: "That email address doesn't look right. Please check it.",
  validation_failed: "That email address doesn't look right. Please check it.",
  email_address_not_authorized: "We couldn't send an email to that address. Please try again later.",
  over_email_send_rate_limit: "We've sent too many emails just now. Please wait a little and try again.",
  over_request_rate_limit: "Too many tries. Please wait a minute and try again.",
  signup_disabled: "New accounts are closed at the moment.",
  user_banned: "This account has been blocked.",
  otp_expired: "That link has expired or was already used. Sign in, or ask for a new link.",
  access_denied: "Sign-in was cancelled. You can try again.",
};
const OTHER_BROWSER = "That link was opened in a different browser. If you just signed up, your email may already be confirmed: try signing in.";
for (const code of ["bad_code_verifier", "flow_state_not_found", "flow_state_expired", "pkce_code_verifier_not_found"]) MESSAGES[code] = OTHER_BROWSER;

export const errorCode = (err: unknown): string => {
  const e = err as { code?: unknown; name?: unknown } | null;
  return typeof e?.code === "string" ? e.code : e?.name === "AuthRetryableFetchError" ? "offline" : "unknown";
};

/** What to tell a learner when signing in fails, from Supabase's error code. */
export function authMessage(code: string): string {
  if (code === "offline") return "We couldn't connect. Check your internet and try again.";
  return Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : "Something went wrong. Please try again.";
}
