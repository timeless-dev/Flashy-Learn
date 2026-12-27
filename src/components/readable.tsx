"use client";

import { useProgress } from "@/lib/progress/provider";
import { showReadings } from "@/lib/readings";

/** A note or explanation in English. The pronunciations in it are left out for people who turned romanization off. */
export function Readable({ text }: { text: string }) {
  const { settings } = useProgress();
  return <>{showReadings(text, settings.romanization !== "never")}</>;
}
