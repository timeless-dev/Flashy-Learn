"use client";

import { Eye, EyeOff, Loader2, Mail, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { authMessage, errorCode, safeNext } from "@/lib/auth";
import { useProgress } from "@/lib/progress/provider";
import { getBrowserSupabase, isGoogleEnabled } from "@/lib/supabase/client";
import { useStoredString } from "@/lib/use-stored";
import { cn } from "@/lib/utils";
import { LAST_LANG_KEY } from "./language-context";
import { Button } from "./ui/button";

type Mode = "signin" | "signup";
/** Which email we sent: one to confirm a new account, or one that signs you in. */
type Sent = "confirm" | "link";

/** Supabase sends one email a minute to the same address. */
const RESEND_AFTER = 60;

const HEADINGS: Record<Mode, [title: string, text: string]> = {
  signin: ["Welcome back", "Sign in to carry on where you left off."],
  signup: ["Create your free account", "Keep your words, streak and scores on every device."],
};

// 16px text: iPhones zoom into the page when a field's text is smaller.
const FIELD =
  "h-13 w-full rounded-2xl border-2 border-slate-200 bg-card px-4 text-base text-ink outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100";

function Heading({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 text-center">
      <h1 className="font-display text-balance text-4xl uppercase leading-none text-ink sm:text-5xl">{title}</h1>
      <p className="mt-2 text-base font-medium text-slate-600">{children}</p>
    </div>
  );
}

export function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const lang = useStoredString(LAST_LANG_KEY);
  const next = safeNext(params.get("next")) ?? (lang ? `/${lang}` : "/#languages");
  const { user, authReady } = useProgress();
  const db = getBrowserSupabase();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  const [wait, setWait] = useState(0);
  const [error, setError] = useState<string | null>(() => {
    const code = params.get("error");
    return code && authMessage(code);
  });
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const emailInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (authReady && user) router.replace(next);
  }, [authReady, user, next, router]);

  // The button stays hidden until Google is set up, because it would only lead to an error page.
  useEffect(() => {
    let active = true;
    void isGoogleEnabled().then((on) => active && setGoogleEnabled(on));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!db) {
    return (
      <div className="surface p-6 text-center">
        <h1 className="font-bold text-ink">Accounts aren&apos;t switched on yet</h1>
        <p className="mt-2 text-sm text-slate-500">
          This site is running in demo mode, so your progress is saved in this browser. Add your Supabase keys to enable sign-in and sync.
        </p>
        <Link href={next} className="mt-4 inline-block text-sm font-semibold text-brand-600">
          Keep learning →
        </Link>
      </div>
    );
  }

  const callback = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  function show(m: Mode, message: string | null = null) {
    setMode(m);
    setSent(null);
    setError(message);
  }

  /** Runs one request with the button busy, and says in plain words what went wrong. */
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      const code = errorCode(err);
      if (code === "user_already_exists" || code === "email_exists") show("signin", authMessage("user_already_exists"));
      else {
        if (code === "email_not_confirmed") setSent("confirm");
        setError(authMessage(code));
      }
    } finally {
      setBusy(false);
    }
  }

  async function signIn() {
    const { error } = await db!.auth.signInWithPassword({ email, password });
    if (error) throw error;
    toast.success(mode === "signup" ? "You're in!" : "Welcome back!");
    router.replace(next);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    void run(async () => {
      if (mode === "signin") return signIn();
      const { data, error } = await db!.auth.signUp({ email, password, options: { emailRedirectTo: callback() } });
      if (error) throw error;
      if (data.session) {
        toast.success("Account created");
        router.replace(next);
      } else if (data.user?.identities?.length === 0) {
        // Supabase doesn't report a taken address as an error, and sends no email for it either.
        show("signin", authMessage("user_already_exists"));
      } else {
        setSent("confirm");
        setWait(RESEND_AFTER);
      }
    });
  }

  function sendEmail(kind: Sent) {
    if (!emailInput.current?.reportValidity() && !sent) return;
    void run(async () => {
      const options = { emailRedirectTo: callback() };
      const { error } =
        kind === "confirm" ? await db!.auth.resend({ type: "signup", email, options }) : await db!.auth.signInWithOtp({ email, options });
      if (error) throw error;
      setSent(kind);
      setWait(RESEND_AFTER);
    });
  }

  async function google() {
    setError(null);
    const { error } = await db!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
    if (error) setError(authMessage(errorCode(error)));
  }

  const errorBox = error && (
    <p role="alert" className="rounded-2xl bg-pop-rose/30 px-4 py-3 text-sm font-semibold leading-snug text-ink">
      {error}
    </p>
  );

  if (sent) {
    const steps = [
      <>
        Open the email we sent to{" "}
        <b className="text-ink [overflow-wrap:anywhere]">{email}</b>
      </>,
      sent === "confirm" ? "Tap the link in it to confirm it's you" : "Tap the link in it, on this device and in this same browser",
      "That's it, you can start learning",
    ];
    return (
      <>
        <Heading title="Check your email">{sent === "confirm" ? "One last step to finish your account." : "Your sign-in link is on its way."}</Heading>
        <div className="surface p-5 sm:p-8">
          <Mail className="mx-auto size-10 text-brand-500" aria-hidden />
          <ol className="mt-5 space-y-3">
            {steps.map((step, i) => (
              <li key={i} className="flex items-center gap-3 text-base font-medium leading-snug text-slate-700">
                <span className="font-display grid size-9 shrink-0 place-items-center rounded-full bg-lemon text-lg leading-none text-ink">{i + 1}</span>
                <span className="min-w-0">{step}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 space-y-3">
            {errorBox}
            {sent === "confirm" && (
              <Button size="xl" className="w-full" disabled={busy} onClick={() => run(signIn)}>
                I&apos;ve tapped it, sign me in
              </Button>
            )}
            <Button variant="outline" size="lg" className="w-full" disabled={busy || wait > 0} onClick={() => sendEmail(sent)}>
              {busy && <Loader2 className="size-4 animate-spin" />}
              {wait > 0 ? `Send again in ${wait}s` : "Send the email again"}
            </Button>
          </div>
          <p className="mt-4 text-center text-sm text-slate-600">Can&apos;t find it? Look in your spam folder.</p>
          <button type="button" onClick={() => show(mode)} className="mx-auto mt-1 block px-3 py-2.5 text-sm font-bold text-brand-600">
            Use a different email
          </button>
        </div>
      </>
    );
  }

  const [title, text] = HEADINGS[mode];
  const other = mode === "signin" ? "signup" : "signin";
  return (
    <>
      <Heading title={title}>{text}</Heading>
      <div className="surface p-5 sm:p-8">
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-bold text-ink">Email</span>
            <input
              ref={emailInput}
              type="email"
              name="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={FIELD}
              placeholder="you@example.com"
            />
          </label>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-bold text-ink">
              {mode === "signup" ? "Choose a password" : "Password"}
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={mode === "signup" ? 6 : undefined}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={cn(FIELD, "pr-14")}
                placeholder={mode === "signup" ? "At least 6 characters" : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-1 grid w-12 place-items-center text-slate-600 hover:text-ink"
              >
                {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>
          </div>
          {errorBox}
          <Button type="submit" size="xl" className="w-full" disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            {mode === "signin" ? "Sign in" : "Create account"}
          </Button>
        </form>

        {mode === "signin" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => sendEmail("link")}
            className="mx-auto mt-2 block px-3 py-2.5 text-center text-sm font-bold text-brand-600 disabled:opacity-50"
          >
            Forgot your password? <span className="whitespace-nowrap">Email me a sign-in link</span>
          </button>
        )}

        {googleEnabled && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
              <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
            </div>
            <Button variant="outline" size="lg" className="w-full" onClick={google}>
              <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
              </svg>
              Continue with Google
            </Button>
          </>
        )}

        <div className="mt-5 border-t-2 border-slate-100 pt-5 text-center">
          <p className="mb-2 text-sm font-medium text-slate-600">{mode === "signin" ? "New to Wordopus?" : "Already have an account?"}</p>
          <Button variant="secondary" size="lg" className="w-full" onClick={() => show(other)}>
            {mode === "signin" ? "Create a free account" : "Sign in instead"}
          </Button>
        </div>
      </div>
      <p className="mx-auto mt-5 flex max-w-sm items-start justify-center gap-2 text-sm leading-snug text-slate-600">
        <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
        Already learned some words on this device? They&apos;ll be added to your account.
      </p>
    </>
  );
}
