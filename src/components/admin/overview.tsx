"use client";

import Link from "next/link";
import { getOverview, type LogEntry } from "@/lib/admin";
import { comparable, fullDay, monthName, share, thisMonth } from "@/lib/admin-figures";
import { buttonVariants } from "../ui/button";
import { PageTitle } from "./admin-nav";
import { dateTime } from "./names";
import { Revenue } from "./revenue";
import { Stat } from "./stat";
import { Loaded, useAdmin } from "./use-admin";

export function Overview() {
  const overview = useAdmin("overview", getOverview);
  const full = comparable(overview.data?.since ?? null, thisMonth());
  return (
    <>
      <PageTitle title="Overview" hint={`${monthName(thisMonth())} so far${full ? ", compared with the same days last month" : ""}.`} />
      <Loaded from={overview}>
        {({ now, before, since, open_reports, log }) => (
          <>
            {!full && (
              <p className="surface mb-3 p-5 text-sm leading-relaxed text-slate-700">
                {since
                  ? `Counting began on ${fullDay(since)}. Visitors are compared with last month once all of that month was counted.`
                  : "No visitors counted yet. Your own visits as an admin never count, so open the site in another browser to see it work."}
              </p>
            )}
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <Stat label="Visitors" now={now.visitors} before={full ? before.visitors : undefined} />
              <Stat
                label="Returning visitors"
                value={share(now.returning, now.visitors)}
                hint={full && before.visitors > 0 ? `Last month: ${share(before.returning, before.visitors)}` : now.visitors > 0 ? `${now.returning} of ${now.visitors}` : undefined}
              />
              <Stat label="Visits" now={now.visits} before={full ? before.visits : undefined} />
              <Stat label="Page views" now={now.pages} before={full ? before.pages : undefined} />
              <Stat label="Sign-ups" now={now.signups} before={before.signups} />
              <Stat
                label="Open reports"
                now={open_reports}
                hint={
                  open_reports > 0 && (
                    <Link href="/admin/reports" className="font-bold text-ink underline underline-offset-2">
                      See reports
                    </Link>
                  )
                }
              />
            </dl>
            <div className="mt-3 grid items-start gap-3 lg:grid-cols-[1fr_340px]">
              <section className="surface min-w-0 p-5 sm:p-6">
                <h2 className="font-display text-2xl uppercase leading-none text-ink">Recent changes</h2>
                {log.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-600">Changes made in this panel appear here.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100">
                    {log.map((l) => (
                      <Change key={l.id} entry={l} />
                    ))}
                  </ul>
                )}
              </section>
              <div className="space-y-3">
                <Revenue visits={now.visits} period="this month so far" />
                <Link href="/admin/audience" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
                  See the audience
                </Link>
              </div>
            </div>
          </>
        )}
      </Loaded>
    </>
  );
}

const DID: Record<string, string> = {
  "word.add": "Added the word",
  "word.save": "Edited the word",
  "word.hide": "Hid the word",
  "word.show": "Showed the word",
  "topic.add": "Added the category",
  "topic.save": "Edited the category",
  "topic.hide": "Hid the category",
  "topic.show": "Showed the category",
  "topic.order": "Reordered categories:",
  "level.save": "Edited the level",
  "reports.fixed": "Fixed reports on",
  "reports.dismissed": "Dismissed reports on",
  "feedback.done": "Marked as done:",
  "feedback.open": "Reopened:",
  "user.block": "Blocked",
  "user.unblock": "Unblocked",
  "user.rename": "Renamed a player to",
};

const text = (v: unknown) => (v === null || v === undefined || v === "" ? "empty" : Array.isArray(v) ? v.join(", ") || "empty" : typeof v === "object" ? JSON.stringify(v) : String(v));

/** Fields an edit changed. Only edits have two complete versions to compare. */
function edits({ action, before, after }: LogEntry) {
  if (!before || !after || !/\.(save|rename)$/.test(action)) return [];
  return Object.keys(after)
    .filter((k) => k !== "updated_at" && text(before[k]) !== text(after[k]))
    .map((k) => ({ field: k.replace("_slugs", "s").replace("_slug", "").replaceAll("_", " "), from: text(before[k]), to: text(after[k]) }));
}

function Change({ entry }: { entry: LogEntry }) {
  const changed = edits(entry);
  return (
    <li className="py-3 text-sm">
      <p className="text-ink [overflow-wrap:anywhere]">
        {DID[entry.action] ?? entry.action} <b>{entry.label}</b>
      </p>
      <p className="mt-0.5 text-xs text-slate-600 [overflow-wrap:anywhere]">
        {dateTime(entry.at)}, {entry.admin ?? "a removed account"}
      </p>
      {changed.length > 0 && (
        <details className="mt-1.5">
          <summary className="w-fit cursor-pointer text-xs font-bold text-slate-700 hover:text-ink">What changed</summary>
          <dl className="mt-2 space-y-2 rounded-2xl bg-slate-100 p-3">
            {changed.map((c) => (
              <div key={c.field}>
                <dt className="text-xs font-bold text-slate-700 first-letter:uppercase">{c.field}</dt>
                <dd className="[overflow-wrap:anywhere]">
                  <span className="text-slate-600">{c.from}</span> <span aria-label="became">→</span> <span className="font-medium text-ink">{c.to}</span>
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </li>
  );
}
