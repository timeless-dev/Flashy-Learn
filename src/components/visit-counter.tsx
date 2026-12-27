"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { CHOICE_KEY, createVisitor, readVisitChoice, setVisitChoice } from "@/lib/visit-choice";
import { useStoredString } from "@/lib/use-stored";
import { Button } from "./ui/button";

/** Study screens keep their buttons at the bottom, where the notice would cover them. */
const FOCUS = /^\/[a-z]{2}\/(?:(?:study|quiz|match|exam|ranked)(?:\/|$)|games\/[^/]+|lessons\/(?:[^/]+\/start|checkpoint\/))/;

const prerendering = () => (document as Document & { prerendering?: boolean }).prerendering === true;

/** An admin's browser that was already counted leaves the figures. It is never given an id here. */
export function markAdminBrowser() {
  if (readVisitChoice()?.id) void send("/admin", "").catch(() => {});
}

async function send(path: string, referrer: string): Promise<"ask" | "create" | "done"> {
  const known = readVisitChoice();
  if (!known || known.choice === "no") return "done";
  const { data } = (await getBrowserSupabase()?.auth.getSession()) ?? {};
  const token = data?.session?.access_token;
  const res = await fetch("/api/visit", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify({ id: known.id, agreed: known.choice === "yes", path, referrer }),
  });
  return res.ok ? (await res.json()).next : "done";
}

/** Counts opened pages, and asks first where the law wants that. */
export function VisitCounter() {
  const path = usePathname();
  const choice = useStoredString(CHOICE_KEY);
  const [asking, setAsking] = useState(false);
  const last = useRef<string | null>(null);
  const referrer = useRef<string | null>(null);
  // One request at a time, so a fast visitor never ends up with two ids.
  const queue = useRef<Promise<void>>(Promise.resolve());

  const count = useCallback((page: string) => {
    queue.current = queue.current.then(async () => {
      try {
        // Only the first page of a tab was reached from another site.
        const from = referrer.current ?? document.referrer;
        let next = await send(page, from);
        if (next === "create" && createVisitor()) next = await send(page, from);
        if (next === "ask") setAsking(true);
        else referrer.current = "";
      } catch {
        // Counting must never get in the way of learning.
      }
    });
  }, []);

  useEffect(() => {
    if (last.current === path || path.startsWith("/admin") || navigator.webdriver || !getBrowserSupabase()) return;
    const start = () => {
      last.current = path;
      if (!asking || choice !== null) count(path);
    };
    if (!prerendering()) return start();
    // The browser loaded this page ahead of time; it counts once somebody sees it.
    document.addEventListener("prerenderingchange", start, { once: true });
    return () => document.removeEventListener("prerenderingchange", start);
  }, [path, asking, choice, count]);

  if (!asking || choice !== null || path.startsWith("/admin") || FOCUS.test(path)) return null;

  const decide = (ok: boolean) => {
    setVisitChoice(ok);
    setAsking(false);
    if (ok) count(path);
  };

  return (
    <section
      aria-label="Counting visits"
      className="fixed inset-x-3 bottom-24 z-40 mx-auto max-w-md rounded-[1.75rem] bg-card p-5 text-ink shadow-lift ring-2 ring-ink/10 sm:inset-x-auto sm:right-5 lg:bottom-5 print:hidden"
    >
      <h2 className="font-display text-2xl uppercase leading-none">Can we count your visit?</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">We’d save a random ID with your visit times, pages per visit, country, device type, the languages you open and the site you came from. Google Analytics counts visits for us too: it sets its own cookies and sends your visit to Google. No name or email. Ad partners may see totals, never your visits.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => decide(false)}>
          No thanks
        </Button>
        <Button variant="outline" onClick={() => decide(true)}>
          That’s fine
        </Button>
      </div>
    </section>
  );
}
