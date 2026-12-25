import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Local calendar day key, e.g. 2026-12-19 (user's timezone). */
export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function shuffle<T>(items: readonly T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample<T>(items: readonly T[], n: number): T[] {
  return shuffle(items).slice(0, n);
}

/** Human friendly interval: 45s, 10m, 3h, 4d, 2mo, 1.2y */
export function formatInterval(ms: number): string {
  const s = Math.max(0, ms / 1000);
  if (s < 60) return "<1m";
  const m = s / 60;
  if (m < 60) return `${Math.round(m)}m`;
  const h = m / 60;
  if (h < 24) return `${Math.round(h)}h`;
  const d = h / 24;
  if (d < 30) return `${Math.round(d)}d`;
  const mo = d / 30;
  if (mo < 12) return `${Math.round(mo)}mo`;
  return `${(d / 365).toFixed(1)}y`;
}

export function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

export function pluralize(n: number, word: string, plural = `${word}s`) {
  return `${n} ${n === 1 ? word : plural}`;
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** "to see; to watch (TV)" → ["see", "watch"]. Same rule as ranked_glosses() in the ranked exam SQL. */
export function glosses(meaning: string): string[] {
  return meaning
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .split(/[,;/]/)
    .map((part) =>
      part
        .replace(/\s+/g, " ")
        .replace(/^[ .!?…]+|[ .!?…]+$/g, "")
        .replace(/^(to be|to|an|a|the) /, ""),
    )
    .filter(Boolean);
}

/** True when two cards could both be the right answer: same word, or a meaning in common. */
export function sameAnswer(a: { term: string; meaning: string }, b: { term: string; meaning: string }): boolean {
  if (a.term === b.term) return true;
  const known = new Set(glosses(a.meaning));
  return glosses(b.meaning).some((g) => known.has(g));
}

export function scopeQuery(scope: {
  topic?: string | null;
  level?: string | null;
  ids?: string[] | null;
  [k: string]: unknown;
}): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(scope)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) {
      if (v.length) params.set(k, v.join(","));
    } else params.set(k, String(v));
  }
  const q = params.toString();
  return q ? `?${q}` : "";
}

/** For searching: lower case and without accents, so "pengyou" finds "péngyou" and "strasse" finds "Straße". Hangul and kana stay whole. */
export function fold(s: string): string {
  return s.toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
}

/** Escape a string for use inside a RegExp. */
export function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
