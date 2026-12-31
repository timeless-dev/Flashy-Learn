"use client";

import { Loader2, MessageCircle } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Dialog } from "./ui/dialog";

const MAX = 2000;

/** Stays at the bottom right of a page. Sessions leave it out, because their answer buttons are down there. */
export function FeedbackButton({ aboveNav = false }: { /** On phones, leave room for the bar at the bottom. */ aboveNav?: boolean }) {
  const [open, setOpen] = useState(false);
  // Kept here, so that closing the dialog by accident loses nothing.
  const [message, setMessage] = useState("");
  if (!isSupabaseConfigured) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label="Give feedback"
        className={cn(
          "fixed right-3 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-3.5 text-sm font-bold text-cream shadow-lift ring-2 ring-cream transition hover:-rotate-2 hover:scale-105 sm:right-5 sm:px-5 print:hidden",
          aboveNav ? "bottom-[calc(max(env(safe-area-inset-bottom),0.75rem)+5.25rem)] lg:bottom-5" : "bottom-[max(env(safe-area-inset-bottom),0.75rem)] sm:bottom-5",
        )}
      >
        <MessageCircle aria-hidden className="size-5" /> <span className="max-sm:hidden">Feedback</span>
      </button>
      {open && <FeedbackForm message={message} setMessage={setMessage} onClose={() => setOpen(false)} />}
    </>
  );
}

function FeedbackForm({ message, setMessage, onClose }: { message: string; setMessage: (m: string) => void; onClose: () => void }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return setError("Write a message first.");
    setBusy(true);
    setError(null);
    const { error: failed } = (await getBrowserSupabase()?.rpc("send_feedback", { p_message: message, p_page: window.location.pathname })) ?? {};
    if (!failed) {
      toast.success("Thank you! We read every message.");
      setMessage("");
      return onClose();
    }
    setBusy(false);
    if (failed.code === "PGRST202") setError("Feedback isn’t open yet.");
    else setError(/failed to fetch|networkerror|load failed/i.test(failed.message) ? "No connection. Check your internet and try again." : failed.message);
  }

  return (
    <Dialog title="Give feedback" onClose={onClose}>
      <form onSubmit={send}>
        <label htmlFor={id} className="flex justify-between gap-4 text-sm font-bold text-ink">
          What do you like, miss or find confusing?
          <span className="font-medium tabular-nums text-slate-600">
            {message.length}/{MAX}
          </span>
        </label>
        <textarea
          id={id}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={MAX}
          rows={5}
          aria-describedby={`${id}-sent`}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-card px-3.5 py-2.5 text-base outline-none focus:border-ink"
        />
        <p id={`${id}-sent`} className="mt-1 text-xs text-slate-600">
          We also see which page you’re on and, if you’re signed in, your account.
        </p>
        {error && (
          <p role="alert" className="mt-2 rounded-xl bg-pop-rose/30 px-3.5 py-2.5 text-sm font-medium text-ink">
            {error}
          </p>
        )}
        <Button type="submit" variant="dark" size="lg" disabled={busy} className="mt-4 w-full">
          {busy && <Loader2 className="size-4 animate-spin" />} Send feedback
        </Button>
      </form>
    </Dialog>
  );
}
