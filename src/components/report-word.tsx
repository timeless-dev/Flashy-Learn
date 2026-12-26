"use client";

import { Flag, Loader2 } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Dialog } from "./ui/dialog";

const REASONS = [
  ["meaning", "Wrong meaning"],
  ["reading", "Wrong reading or sound"],
  ["example", "Bad example"],
  ["other", "Something else"],
] as const;
const MAX = 500;

/** Lets a learner, signed in or not, say that a word is wrong. */
export function ReportWord({ cardId, term, className }: { cardId: string; term: string; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!isSupabaseConfigured) return null;
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation(); // a tap on a flashcard flips it
          setOpen(true);
        }}
        onKeyDown={(e) => {
          // Enter and Space rate a flashcard, unless somebody tabbed to this button.
          if ((e.key === "Enter" || e.key === " ") && e.currentTarget.matches(":focus-visible")) e.stopPropagation();
        }}
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-slate-500 hover:bg-ink/5 hover:text-ink", className)}
      >
        <Flag className="size-3.5" /> Report a problem
      </button>
      {open && <ReportForm cardId={cardId} term={term} onClose={() => setOpen(false)} />}
    </>
  );
}

function ReportForm({ cardId, term, onClose }: { cardId: string; term: string; onClose: () => void }) {
  const id = useId();
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setError("Choose what’s wrong.");
    setBusy(true);
    setError(null);
    const { error: failed } = (await getBrowserSupabase()?.rpc("report_word", { p_card: cardId, p_reason: reason, p_note: note })) ?? {};
    if (!failed) {
      toast.success("Thank you! We’ll take a look.");
      return onClose();
    }
    setBusy(false);
    if (failed.code === "PGRST202") setError("Reports aren’t open yet.");
    else setError(/failed to fetch|networkerror|load failed/i.test(failed.message) ? "No connection. Check your internet and try again." : failed.message);
  }

  return (
    <Dialog title="Report a problem" onClose={onClose}>
      <form onSubmit={send}>
        <fieldset>
          <legend className="text-sm text-slate-700">
            What’s wrong with <b className="font-kr text-ink">{term}</b>?
          </legend>
          <div className="mt-3 space-y-1.5">
            {REASONS.map(([value, label]) => (
              <label key={value} className={cn("flex h-11 cursor-pointer items-center gap-3 rounded-xl px-3.5 text-[15px] font-medium", reason === value ? "bg-lemon" : "bg-slate-100 hover:bg-slate-200")}>
                <input type="radio" name={id} checked={reason === value} onChange={() => setReason(value)} className="size-4 accent-ink" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor={`${id}-note`} className="mt-4 flex justify-between text-sm font-bold text-ink">
          Tell us more (optional)
          <span className="font-medium tabular-nums text-slate-600">
            {note.length}/{MAX}
          </span>
        </label>
        <textarea
          id={`${id}-note`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={MAX}
          rows={3}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-card px-3.5 py-2.5 text-[15px] outline-none focus:border-ink"
        />
        {error && (
          <p role="alert" className="mt-2 rounded-xl bg-pop-rose/30 px-3.5 py-2.5 text-sm font-medium text-ink">
            {error}
          </p>
        )}
        <Button type="submit" variant="dark" size="lg" disabled={busy} className="mt-4 w-full">
          {busy && <Loader2 className="size-4 animate-spin" />} Send report
        </Button>
      </form>
    </Dialog>
  );
}
