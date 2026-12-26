// How the admin panel turns counts into figures. Kept free of React so it can be tested.

/** Fewer people than this say nothing about how many come back. */
export const ENOUGH = 20;

/** Never rounds up to everybody or down to nobody. */
export function share(part: number, whole: number): string {
  if (whole <= 0) return "—";
  const pct = Math.round((part / whole) * 100);
  if (pct === 0 && part > 0) return "<1%";
  if (pct >= 100 && part < whole) return ">99%";
  return `${pct}%`;
}

/** Null when there is nothing to compare with. */
export function change(now: number, before: number): string | null {
  if (before <= 0) return null;
  const pct = Math.round(((now - before) / before) * 100);
  return pct > 0 ? `+${pct}%` : pct < 0 ? `−${-pct}%` : "0%";
}

/** The share that came back, or null while too few people have had the chance. */
export function cameBack({ of, came }: { of: number; came: number }): string | null {
  return of < ENOUGH ? null : share(came, of);
}

/** `rate` is dollars per 1,000 visits. */
export const revenue = (visits: number, rate: number) => (visits / 1000) * rate;

export const money = (n: number) => {
  const digits = n < 1000 && !Number.isInteger(n) ? 2 : 0;
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
};

export const count = (n: number) => n.toLocaleString("en-US");
export const counted = (n: number, word: string, plural = `${word}s`) => `${count(n)} ${n === 1 ? word : plural}`;

/** Axis steps from 0: whole, round (1, 2 or 5 times a power of ten) and at most four of them. */
export function ticks(max: number): number[] {
  let step = 1;
  for (let i = 0; max / step > 4; i++) step = [2, 5, 10][i % 3] * 10 ** Math.floor(i / 3);
  const steps = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: steps + 1 }, (_, i) => i * step);
}

// Months are "2026-12", days "2026-12-24", both in UTC like the database's own.
const date = (key: string) => new Date(`${key.length === 7 ? `${key}-01` : key}T00:00:00Z`);
const format = (key: string, options: Intl.DateTimeFormatOptions) => date(key).toLocaleDateString("en-US", { timeZone: "UTC", ...options });

export const monthName = (month: string) => format(month, { month: "long", year: "numeric" });
export const shortMonth = (month: string) => format(month, { month: "short" });
export const dayName = (day: string) => format(day, { month: "long", day: "numeric" });
export const shortDay = (day: string) => format(day, { month: "short", day: "numeric" });
export const fullDay = (day: string) => format(day, { month: "long", day: "numeric", year: "numeric" });

/** Whether all of last month was counted. `since` is the day counting began. */
export const comparable = (since: string | null, month: string) => since !== null && since <= `${monthsBetween("0000-00", month, 2)[1]}-01`;

export const thisMonth = () => new Date().toISOString().slice(0, 7);

/** Newest first. Always at least `to`, and at most `limit` months. */
export function monthsBetween(from: string, to: string, limit = 240): string[] {
  const out = [to];
  let [y, m] = to.split("-").map(Number);
  while (out[out.length - 1] > from && out.length < limit) {
    if (--m === 0) [y, m] = [y - 1, 12];
    out.push(`${y}-${String(m).padStart(2, "0")}`);
  }
  return out;
}

/** The month in an address, or the current one when it is missing, broken or still to come. */
export function readMonth(value: string | null, now: string): string {
  return value && /^20\d\d-(0[1-9]|1[0-2])$/.test(value) && value <= now ? value : now;
}
