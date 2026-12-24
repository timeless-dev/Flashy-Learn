"use client";

import { Loader2, Mail, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useProgress } from "@/lib/progress/provider";
import { getBrowserSupabase, isGoogleEnabled } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

function safeNext(raw: string | null) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}

type Mode = "signin" | "signup" | "magic";

export function LoginForm() {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("next"));
  const { user, authReady } = useProgress();
  const db = getBrowserSupabase();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error"));
  const [googleEnabled, setGoogleEnabled] = useState(false);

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

  if (!db) {
    return (
      <div className="surface p-6 text-center">
        <p className="font-bold text-ink">Accounts aren&apos;t switched on yet</p>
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

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!db) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "signin") {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Welcome back!");
        router.replace(next);
      } else if (mode === "signup") {
        const { data, error } = await db.auth.signUp({ email, password, options: { emailRedirectTo: callback() } });
        if (error) throw error;
        if (data.session) {
          toast.success("Account created");
          router.replace(next);
        } else setSent(true);
      } else {
        const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: callback() } });
        if (error) throw error;
        setSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    if (!db) return;
    setError(null);
    const { error } = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
    if (error) setError(error.message);
  }

  if (sent) {
    return (
      <div className="surface p-8 text-center">
        <Mail className="mx-auto size-10 text-brand-500" />
        <p className="mt-3 text-lg font-bold text-ink">Check your inbox</p>
        <p className="mt-1 text-sm text-slate-500">
          We sent a link to <b>{email}</b>. Open it on this device to finish signing in.
        </p>
        <button type="button" onClick={() => setSent(false)} className="mt-4 text-sm font-semibold text-brand-600">
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <div className="surface p-6 sm:p-8">
      <div role="tablist" className="mb-6 grid grid-cols-3 gap-1 rounded-full bg-slate-100 p-1">
        {(
          [
            ["signin", "Sign in"],
            ["signup", "Create account"],
            ["magic", "Email link"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={cn(
              "rounded-full py-2.5 text-xs font-bold transition sm:text-sm",
              mode === m ? "bg-ink text-cream" : "text-slate-600 hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="text-xs font-semibold text-slate-600">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-card px-3.5 text-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            placeholder="you@example.com"
          />
        </label>
        {mode !== "magic" && (
          <label className="block">
            <span className="text-xs font-semibold text-slate-600">Password</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-card px-3.5 text-sm outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
              placeholder={mode === "signup" ? "At least 6 characters" : "••••••••"}
            />
          </label>
        )}
        {error && <p className="rounded-2xl bg-pop-rose/30 px-3.5 py-2.5 text-sm font-medium text-ink">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send me a link"}
        </Button>
      </form>

      {googleEnabled && (
        <>
          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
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

      <p className="mt-6 flex items-start gap-2 rounded-xl bg-brand-50 px-3.5 py-3 text-xs leading-relaxed text-brand-800">
        <Sparkles className="mt-0.5 size-3.5 shrink-0" />
        Anything you studied as a guest on this device is added to your account when you sign in.
      </p>
    </div>
  );
}
