"use client";

import { GoogleAnalytics } from "@next/third-parties/google";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStoredString } from "@/lib/use-stored";
import { CHOICE_KEY, VISITOR_KEY } from "@/lib/visit-choice";

/** Google keeps its own ids in cookies, on the widest domain the browser let it use. */
function removeGoogleCookies() {
  const parts = window.location.hostname.split(".");
  const domains = ["", ...parts.map((_, i) => `; domain=${parts.slice(i).join(".")}`)];
  for (const name of document.cookie.split("; ").map((c) => c.split("=")[0])) {
    if (!/^_ga(_|$)/.test(name)) continue;
    for (const domain of domains) document.cookie = `${name}=; path=/; max-age=0${domain}`;
  }
}

/**
 * Google Analytics, only for browsers the visit counter may count. A browser gets a visitor id once the law allows it
 * or the visitor agrees, and loses it when they say no, so there is one choice for both.
 */
export function Analytics({ gaId }: { gaId: string }) {
  const admin = usePathname().startsWith("/admin");
  const visitor = useStoredString(VISITOR_KEY);
  const counted = useStoredString(CHOICE_KEY) !== "no" && visitor !== null;
  const on = counted && !admin;

  // Once loaded, Google's script stays on the page: this is its own switch for sending nothing.
  useEffect(() => {
    Object.assign(window, { [`ga-disable-${gaId}`]: !on });
  }, [gaId, on]);

  useEffect(() => {
    if (!counted) removeGoogleCookies();
  }, [counted]);

  return on ? <GoogleAnalytics gaId={gaId} /> : null;
}
