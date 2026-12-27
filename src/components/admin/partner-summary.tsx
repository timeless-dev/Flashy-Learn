"use client";

import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import type { Audience } from "@/lib/admin";
import { cameBack, count, dayName, fullDay, monthName, share } from "@/lib/admin-figures";
import { Button, buttonVariants } from "../ui/button";
import { dayColumns, useMonth } from "./audience";
import { BarList, Columns } from "./charts";
import { Definitions } from "./definitions";
import { countryName, deviceName, languageName } from "./names";
import { Loaded } from "./use-admin";

/** One printable page for ad partners: no personal details and no revenue. */
export function PartnerSummary() {
  const { month, now, audience } = useMonth();
  return (
    <>
      <div className="mb-4 flex flex-wrap justify-between gap-2 print:hidden">
        <Link href={`/admin/audience${month === now ? "" : `?month=${month}`}`} className={buttonVariants({ variant: "outline" })}>
          <ArrowLeft className="size-4" /> Audience
        </Link>
        <Button variant="dark" disabled={!audience.data} onClick={() => window.print()}>
          <Printer className="size-4" /> Print or save as PDF
        </Button>
      </div>
      <Loaded from={audience}>{(a) => <Sheet a={a} month={month} current={month === now} />}</Loaded>
    </>
  );
}

function Sheet({ a, month, current }: { a: Audience; month: string; current: boolean }) {
  const last = a.days[a.days.length - 1]?.day;
  const back = [
    ["1 day", a.back.d1],
    ["7 days", a.back.d7],
    ["30 days", a.back.d30],
  ] as const;
  return (
    <article className="surface mx-auto max-w-3xl p-6 text-ink sm:p-10 print:max-w-none print:rounded-none print:bg-transparent print:p-0 print:shadow-none">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
        <div>
          <p className="font-display text-3xl uppercase leading-none">Wordopus</p>
          <p className="mt-1 text-sm text-slate-700">Language flashcards, quizzes and exams. {window.location.host}</p>
        </div>
        <div className="text-right">
          <h1 className="text-lg font-bold leading-tight">Audience, {monthName(month)}</h1>
          {current && last && <p className="text-sm text-slate-700">Month so far, up to {dayName(last)}</p>}
        </div>
      </header>

      <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4 print:grid-cols-4">
        <Big label="Visitors" value={count(a.visitors)} />
        <Big label="Returning visitors" value={share(a.returning, a.visitors)} />
        <Big label="Visits" value={count(a.visits)} />
        <Big label="Page views" value={count(a.pages)} />
      </dl>

      <h2 className="mb-4 mt-7 text-sm font-bold print:mb-3 print:mt-4">Visitors per day</h2>
      <Columns plain data={dayColumns(a)} unit={["visitor", "visitors"]} every={5} />

      <div className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2 print:mt-3 print:grid-cols-2 print:gap-y-3">
        <Part title="Top countries">
          <BarList all rows={a.countries.slice(0, 5)} whole={a.visitors} name={countryName} />
        </Part>
        <Part title="Languages they learn">
          <BarList all rows={a.languages.slice(0, 5)} whole={a.visitors} name={languageName} />
        </Part>
        <Part title="Devices">
          <BarList all rows={a.devices} whole={a.visitors} name={deviceName} />
        </Part>
        <Part title="Loyalty">
          <dl className="space-y-1.5 text-sm">
            {back.map(([after, b]) => (
              <Line key={after} label={`Came back after ${after}`} value={cameBack(b) ?? "Not enough data yet"} />
            ))}
            <Line label="Active learners with an account" value={count(a.learners[a.learners.length - 1]?.count ?? 0)} />
          </dl>
        </Part>
      </div>

      <footer className="mt-7 border-t border-slate-300 pt-4 print:mt-3 print:pt-2">
        <Definitions />
        <p className="mt-3 text-xs leading-relaxed text-slate-600 print:mt-1.5 print:leading-snug">
          Measured by Wordopus itself, in UTC days. {a.since && `Counting began on ${fullDay(a.since)}. `}Bots, our own team and people who declined to be counted are left out.
        </p>
      </footer>
    </article>
  );
}

function Big({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-slate-700">{label}</dt>
      <dd className="font-display mt-1 text-4xl leading-none">{value}</dd>
    </div>
  );
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-3 text-sm font-bold print:mb-1.5">{title}</h2>
      {children}
    </section>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-700">{label}</dt>
      <dd className="text-right font-bold">{value}</dd>
    </div>
  );
}
