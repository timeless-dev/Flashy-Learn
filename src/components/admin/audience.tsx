"use client";

import { FileText } from "lucide-react";
import Link from "next/link";
import { getAudience, type Audience as Data, type Back } from "@/lib/admin";
import { cameBack, count, dayName, ENOUGH, fullDay, monthName, monthsBetween, readMonth, share, shortDay, shortMonth, thisMonth } from "@/lib/admin-figures";
import { buttonVariants } from "../ui/button";
import { PageTitle } from "./admin-nav";
import { BarList, Columns } from "./charts";
import { Definitions } from "./definitions";
import { countryName, deviceName, languageName, sourceName } from "./names";
import { Revenue } from "./revenue";
import { Stat } from "./stat";
import { Loaded, useAdmin, useQuery } from "./use-admin";

/** The figures of the month in the address. */
export function useMonth() {
  const { params, set } = useQuery();
  const now = thisMonth();
  const month = readMonth(params.get("month"), now);
  return { month, now, set, audience: useAdmin(month, () => getAudience(month)) };
}

export function Audience() {
  const { month, now, set, audience } = useMonth();
  const since = audience.last?.since;
  const months = monthsBetween(since && since.slice(0, 7) < month ? since.slice(0, 7) : month, now);

  return (
    <>
      <PageTitle title="Audience">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Month"
            value={month}
            onChange={(e) => set({ month: e.target.value === now ? null : e.target.value })}
            className="h-10 rounded-full border-2 border-ink/15 bg-card px-4 text-sm font-bold text-ink outline-none focus:border-ink"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
          <Link href={`/admin/audience/summary?month=${month}`} className={buttonVariants({ variant: "dark" })}>
            <FileText className="size-4" /> Partner summary
          </Link>
        </div>
      </PageTitle>
      <Loaded from={audience}>{(a) => <Figures a={a} month={month} current={month === now} />}</Loaded>
    </>
  );
}

function Figures({ a, month, current }: { a: Data; month: string; current: boolean }) {
  return (
    <div className="space-y-3">
      <p className="surface p-5 text-sm leading-relaxed text-slate-700">
        {a.since ? `Counting began on ${fullDay(a.since)}. ` : "Nobody has been counted yet. "}
        People who decline to be counted aren’t in these numbers, so the real audience is larger. Bots and admins are left out too.
      </p>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Visitors" now={a.visitors} />
        <Stat label="New" now={a.new} hint={a.visitors > 0 && `${share(a.new, a.visitors)} of visitors`} />
        <Stat label="Returning" now={a.returning} hint={a.visitors > 0 && `${share(a.returning, a.visitors)} of visitors`} />
        <Stat label="Visits" now={a.visits} hint={`${count(a.pages)} page views`} />
      </dl>

      <Panel title="Visitors per day">
        <Columns data={dayColumns(a)} unit={["visitor", "visitors"]} every={5} />
      </Panel>

      <div className="grid items-start gap-3 lg:grid-cols-2">
        <Panel title="Visitors per week">
          <ul className="divide-y divide-slate-100 text-sm">
            {a.weeks.map((w) => (
              <li key={w.week} className="flex justify-between gap-4 py-2">
                <span className="text-slate-700">{w.week === w.to ? dayName(w.week) : `${shortDay(w.week)} to ${shortDay(w.to)}`}</span>
                <span className="font-bold tabular-nums">{count(w.visitors)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Did they come back?" hint={`Shown once ${ENOUGH} people have had the chance.`}>
          <dl className="divide-y divide-slate-100 text-sm">
            <CameBack after="1 day later" back={a.back.d1} />
            <CameBack after="7 days later" back={a.back.d7} />
            <CameBack after="30 days later" back={a.back.d30} />
          </dl>
        </Panel>
        <Panel title="Countries">
          <BarList rows={a.countries} whole={a.visitors} name={countryName} />
        </Panel>
        <Panel title="Where they came from">
          <BarList rows={a.sources} whole={a.visitors} name={sourceName} />
        </Panel>
        <Panel title="Languages" hint="One visitor can learn several.">
          <BarList rows={a.languages} whole={a.visitors} name={languageName} />
        </Panel>
        <Panel title="Devices">
          <BarList rows={a.devices} whole={a.visitors} name={deviceName} />
        </Panel>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[1fr_340px]">
        <Panel title="Active learners per month" hint="Signed-in accounts that studied. This goes back further than visitor counting.">
          <Columns
            data={a.learners.map((l) => ({ key: l.month, name: monthName(l.month.slice(0, 7)), short: shortMonth(l.month), value: l.count }))}
            unit={["learner", "learners"]}
          />
        </Panel>
        <Revenue visits={a.visits} period={current ? "this month so far" : `in ${monthName(month)}`} />
      </div>
      <Panel title="How these are counted">
        <Definitions />
      </Panel>
    </div>
  );
}

export const dayColumns = (a: Data) => a.days.map((d) => ({ key: d.day, name: dayName(d.day), short: String(Number(d.day.slice(8))), value: d.visitors }));

function CameBack({ after, back }: { after: string; back: Back }) {
  const figure = cameBack(back);
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-slate-700">{after}</dt>
      <dd className="text-right">
        {figure ? (
          <>
            <b className="text-lg text-ink">{figure}</b> <span className="text-slate-600">of {count(back.of)}</span>
          </>
        ) : (
          <span className="text-slate-600">Not enough data yet</span>
        )}
      </dd>
    </div>
  );
}

export function Panel({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="surface min-w-0 p-5 sm:p-6">
      <h2 className="font-display text-2xl uppercase leading-none text-ink">{title}</h2>
      {hint && <p className="mt-1.5 text-sm text-slate-600">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
