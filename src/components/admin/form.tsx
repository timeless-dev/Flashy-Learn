"use client";

import { ChevronLeft, ChevronRight, Loader2, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { PAGE, refreshSite } from "@/lib/admin";
import { count } from "@/lib/admin-figures";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";

export const INPUT =
  "w-full rounded-xl border border-slate-300 bg-card px-3.5 text-[15px] text-ink outline-none transition focus:border-ink aria-invalid:border-poppy aria-invalid:ring-2 aria-invalid:ring-poppy/25";
export const SELECT = "h-10 rounded-full border-2 border-ink/15 bg-card px-4 text-sm font-bold text-ink outline-none focus:border-ink";

type InputProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean };

/** A label, its input, and what is wrong with it. */
export function Field({ label, hint, error, className, children }: { label: string; hint?: React.ReactNode; error?: string | null; className?: string; children: (props: InputProps) => React.ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {label}
      </label>
      <div className="mt-1.5">{children({ id, "aria-describedby": hint || error ? `${id}-note` : undefined, "aria-invalid": !!error })}</div>
      {(error || hint) && (
        <p id={`${id}-note`} className={cn("mt-1.5 text-sm leading-snug first-letter:uppercase", error ? "font-medium text-poppy" : "text-slate-600")}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl bg-pop-rose/30 px-4 py-3 text-sm font-medium leading-relaxed text-ink">
      {children}
    </div>
  );
}

/** Runs one change at a time and says what happened. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  async function run(change: () => Promise<unknown>, done: { say?: string; undo?: () => void; site?: boolean; then?: () => void }) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await change();
      if (done.site) await publish();
      if (done.say) toast.success(done.say, done.undo && { action: { label: "Undo", onClick: done.undo } });
      done.then?.();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, run };
}

/** Puts saved content on the site, or says that it will take a while. */
export async function publish() {
  if (!(await refreshSite())) toast.warning("Saved. The site may take a few hours to show it.");
}

export function SubmitButton({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" variant="dark" size="lg" disabled={busy}>
      {busy && <Loader2 className="size-4 animate-spin" />} {children}
    </Button>
  );
}

/** Reports what was typed once the typing pauses. */
export function SearchBox({ value, label, onSearch, className }: { value: string; label: string; onSearch: (v: string) => void; className?: string }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  // Back and Forward change the search from outside.
  if (value !== seen) {
    setSeen(value);
    if (value !== text.trim()) setText(value);
  }
  const search = useRef(onSearch);
  useEffect(() => {
    search.current = onSearch;
  });
  useEffect(() => {
    if (text.trim() === seen) return;
    const t = setTimeout(() => search.current(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text, seen]);
  return (
    <label className={cn("relative block", className)}>
      <span className="sr-only">{label}</span>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={label} className={cn(INPUT, "h-10 rounded-full pl-10")} />
    </label>
  );
}

/** `page` counts from 0. */
export function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const text = useRef<HTMLSpanElement>(null);
  const pressed = useRef<{ page: number; button: HTMLButtonElement } | null>(null);
  // The list can't hold the focus while it loads, so give it back afterwards.
  useEffect(() => {
    const p = pressed.current;
    if (!p || p.page !== page || text.current?.closest("[inert]")) return;
    pressed.current = null;
    // Somebody who moved on meanwhile stays where they are.
    const now = document.activeElement;
    if (now && now !== document.body && now !== p.button) return;
    (p.button.disabled ? text.current : p.button)?.focus({ preventScroll: true });
  });
  if (total <= PAGE && page === 0) return null;
  const go = (p: number, button: HTMLButtonElement) => {
    pressed.current = { page: p, button };
    onPage(p);
    window.scrollTo({ top: 0 });
  };
  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-sm text-slate-700">
      <span ref={text} tabIndex={-1}>
        {count(Math.min(total, page * PAGE + 1))} to {count(Math.min(total, (page + 1) * PAGE))} of {count(total)}
      </span>
      <span className="flex gap-2">
        <Button variant="outline" size="icon" aria-label="Previous page" disabled={page === 0} onClick={(e) => go(page - 1, e.currentTarget)}>
          <ChevronLeft className="size-4" />
        </Button>
        <Button variant="outline" size="icon" aria-label="Next page" disabled={(page + 1) * PAGE >= total} onClick={(e) => go(page + 1, e.currentTarget)}>
          <ChevronRight className="size-4" />
        </Button>
      </span>
    </div>
  );
}

export const readPage = (v: string | null) => (v && /^\d{1,5}$/.test(v) ? Math.max(0, Number(v) - 1) : 0);
