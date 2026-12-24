"use client";

import { Pencil, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { RankedUnavailable, type BoardRow, type RankedExam, type RankedStatus } from "@/lib/ranked";
import { RANKED_SIZE } from "@/lib/ranked-size";
import type { Language } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";
import { FRIENDS } from "../landing/languages/friends";
import { Button, buttonVariants } from "../ui/button";
import { ProgressBar, Skeleton } from "../ui/primitives";
import { NicknameForm } from "./nickname-form";
import { useLearnedCount } from "./ranked-card";
import { useLeaderboard, useRankedStatus } from "./use-ranked";

export function LeaderboardView({ language }: { language: Language }) {
  const { board, error, loading, reload } = useLeaderboard(language.code);
  const mine = useRankedStatus(language.code);
  const Mascot = FRIENDS[language.code]?.Art;

  if (error instanceof RankedUnavailable || mine.error instanceof RankedUnavailable) {
    return (
      <Notice title="Not open yet" art={Mascot && <Mascot className="mx-auto w-28" />}>
        The {language.name} leaderboard hasn’t been switched on. Keep learning: the words you know now will count when it opens.
      </Notice>
    );
  }

  const refresh = () => {
    reload();
    mine.reload();
  };

  return (
    // On a phone your own exams sit between the podium and the long list.
    <div className="grid items-start gap-3 lg:grid-cols-[1fr_360px] lg:grid-rows-[auto_1fr] lg:gap-x-6">
      <section aria-label="Top three" className="min-w-0 space-y-3">
        {loading ? (
          <>
            <Skeleton className="h-80 rounded-[2rem]" />
            <Skeleton className="h-16" />
          </>
        ) : !board ? (
          <Notice title="Couldn’t load the board">
            {error?.message}
            <span className="mt-5 block">
              <Button variant="dark" onClick={refresh}>
                <RotateCcw className="size-4" /> Try again
              </Button>
            </span>
          </Notice>
        ) : board.rows.length === 0 ? (
          <Notice title="First place is free" art={Mascot && <Mascot className="mx-auto w-32" />}>
            Nobody has scored in {language.name} yet. Finish a ranked exam and the top spot is yours.
          </Notice>
        ) : (
          <Podium rows={board.rows.slice(0, 3)} />
        )}
      </section>

      <aside aria-label="Your ranked exams" className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        {mine.loading ? (
          <Skeleton className="h-72 rounded-[1.75rem]" />
        ) : mine.status ? (
          <MyExams language={language} status={mine.status} onChange={refresh} />
        ) : mine.signedIn ? (
          <div className="surface p-6 text-sm text-slate-600">
            <p>{mine.error?.message}</p>
            <Button variant="outline" className="mt-4" onClick={refresh}>
              <RotateCcw className="size-4" /> Try again
            </Button>
          </div>
        ) : (
          <GuestPanel language={language} />
        )}
      </aside>

      {board && board.rows.length > 0 && (
        <section aria-label={`${language.name} leaderboard`} className="min-w-0 space-y-3">
          {board.rows.length > 3 && (
            <ol className="surface divide-y divide-slate-100 overflow-hidden" start={4}>
              {board.rows.slice(3).map((r) => (
                <Row key={r.nickname} row={r} />
              ))}
            </ol>
          )}
          {board.me && !board.rows.some((r) => r.me) && (
            <ol className="surface overflow-hidden" start={board.me.place} aria-label="Your place">
              <Row row={board.me} />
            </ol>
          )}
          <p className="px-2 text-sm text-slate-600">
            {board.players > 50 ? `Top 50 of ${board.players.toLocaleString("en-US")} players. ` : ""}Equal points: fewer tries goes first.
          </p>
        </section>
      )}
    </div>
  );
}

function Notice({ title, art, children }: { title: string; art?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="poster bg-lemon px-6 py-12 text-center text-ink">
      {art}
      <h2 className="font-display mt-4 text-5xl uppercase leading-[0.9]">{title}</h2>
      <div className="mx-auto mt-3 max-w-md text-balance font-medium leading-snug">{children}</div>
    </div>
  );
}

// First in the middle, second on the left, third on the right.
const STEPS = [
  { order: "order-2", block: "h-44 sm:h-56 bg-tomato", tilt: "" },
  { order: "order-1", block: "h-32 sm:h-40 bg-candy", tilt: "-rotate-2" },
  { order: "order-3", block: "h-24 sm:h-32 bg-leaf", tilt: "rotate-2" },
];

function Podium({ rows }: { rows: BoardRow[] }) {
  return (
    <ol className="poster flex items-end justify-center gap-2 bg-lemon px-3 pt-10 text-ink sm:gap-4 sm:px-8 sm:pt-14">
      {rows.map((r, i) => (
        <li key={r.nickname} className={cn("flex w-1/3 max-w-48 flex-col items-center text-center", STEPS[i].order)}>
          {r.me && <span className="mb-1.5 rounded-full bg-ink px-2.5 py-1 text-xs font-bold text-cream">You</span>}
          <span className={cn("max-w-full text-balance break-words text-sm font-bold leading-tight sm:text-lg", STEPS[i].tilt)}>{r.nickname}</span>
          <span className={cn("mt-3 flex w-full flex-col items-center rounded-t-3xl px-1 pt-4", STEPS[i].block)}>
            <span className="font-display text-5xl leading-none sm:text-7xl">{r.place}</span>
            <span className="mt-2 text-sm font-bold sm:text-base">{pluralize(r.points, "point")}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Row({ row }: { row: BoardRow }) {
  return (
    <li className={cn("flex items-center gap-4 px-4 py-3 sm:px-6", row.me && "bg-lemon")}>
      <span className="font-display w-9 shrink-0 text-center text-2xl leading-none tabular-nums">{row.place}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-ink">
          {row.nickname}
          {row.me && " (you)"}
        </span>
        <span className="block text-xs font-medium text-slate-600">
          {row.perfect > 0 ? `${pluralize(row.perfect, "perfect exam")}, ` : ""}
          {pluralize(row.tries, "try", "tries")}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="font-display block text-3xl leading-none tabular-nums">{row.points}</span>
        <span className="text-xs font-medium text-slate-600">{row.points === 1 ? "point" : "points"}</span>
      </span>
    </li>
  );
}

function GuestPanel({ language }: { language: Language }) {
  const { learned, loading } = useLearnedCount(language.code);
  return (
    <div className="surface p-6">
      <h2 className="font-display text-3xl uppercase leading-none text-ink">Join in</h2>
      <p className="mt-3 leading-snug text-slate-700">
        Every {RANKED_SIZE} words you learn unlock a ranked exam. Sign in so your points can be saved.
      </p>
      {!loading && learned > 0 && (
        <p className="mt-3 rounded-2xl bg-lemon px-4 py-3 text-sm font-semibold text-ink">
          {pluralize(learned, "word")} learned on this device. They move to your account when you sign in.
        </p>
      )}
      <Link href={`/login?next=${encodeURIComponent(`/${language.code}/leaderboard`)}`} className={buttonVariants({ variant: "dark", size: "lg", className: "mt-5 w-full" })}>
        Sign in
      </Link>
      <Link href={`/${language.code}/study`} className={buttonVariants({ variant: "outline", size: "lg", className: "mt-2 w-full" })}>
        Keep learning
      </Link>
    </div>
  );
}

const SHOWN = 6;

function MyExams({ language, status, onChange }: { language: Language; status: RankedStatus; onChange: () => void }) {
  const [editing, setEditing] = useState(false);
  const [all, setAll] = useState(false);
  // Exams that can still earn points come first.
  const exams = [...status.exams].sort((a, b) => Number(a.best >= a.total) - Number(b.best >= b.total) || b.number - a.number);
  const next = (status.exams[0]?.number ?? 0) + 1;
  const needsName = !status.nickname && status.exams.length > 0;

  return (
    <div className="surface space-y-5 p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-ink">Your points</h2>
          <p className="font-display mt-1 text-6xl leading-none tabular-nums text-ink">{status.points}</p>
        </div>
        {status.place && <p className="font-display rotate-3 rounded-2xl bg-candy px-4 py-3 text-2xl uppercase leading-none text-ink">Place {status.place}</p>}
      </div>

      {needsName || editing ? (
        <NicknameForm
          initial={status.nickname ?? ""}
          onSaved={() => {
            setEditing(false);
            onChange();
          }}
          onCancel={editing ? () => setEditing(false) : undefined}
        />
      ) : (
        status.nickname && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl bg-slate-100 px-4 py-3 text-left transition hover:bg-slate-200"
          >
            <span className="min-w-0">
              <span className="block text-xs font-medium text-slate-600">Nickname</span>
              <span className="block truncate font-bold text-ink">{status.nickname}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
              <Pencil className="size-4" /> Change
            </span>
          </button>
        )
      )}

      <div>
        <p className="flex justify-between text-sm font-bold text-ink">
          <span>Next: exam {next}</span>
          <span className="tabular-nums">
            {status.waiting} of {RANKED_SIZE} words
          </span>
        </p>
        <ProgressBar value={status.waiting} max={RANKED_SIZE} className="mt-2 h-3" barClassName="bg-tomato" />
        <Link href={`/${language.code}/study`} className={buttonVariants({ variant: exams.length ? "outline" : "dark", size: "lg", className: "mt-3 w-full" })}>
          Learn more words
        </Link>
      </div>

      {exams.length > 0 && (
        <ul className="space-y-2">
          {(all ? exams : exams.slice(0, SHOWN)).map((e) => (
            <ExamRow key={e.number} lang={language.code} exam={e} locked={needsName} />
          ))}
        </ul>
      )}
      {exams.length > SHOWN && (
        <Button variant="ghost" className="w-full" onClick={() => setAll((v) => !v)}>
          {all ? "Show fewer" : `Show all ${exams.length} exams`}
        </Button>
      )}
    </div>
  );
}

function ExamRow({ lang, exam, locked }: { lang: string; exam: RankedExam; locked: boolean }) {
  const perfect = exam.best >= exam.total;
  return (
    <li className={cn("flex items-center gap-3 rounded-2xl p-3 pl-4", perfect ? "bg-leaf" : "bg-slate-100")}>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-ink">Exam {exam.number}</span>
        <span className={cn("block text-sm", perfect ? "font-medium text-ink" : "text-slate-600")}>
          {exam.tries ? `Best ${exam.best} of ${exam.total}` : `${exam.total} words`}
        </span>
      </span>
      {perfect ? (
        <span className="px-2 text-sm font-bold text-ink">Perfect</span>
      ) : (
        !locked && (
          <Link href={`/${lang}/ranked?exam=${exam.number}`} className={buttonVariants({ variant: exam.tries ? "secondary" : "dark" })}>
            {exam.open ? "Continue" : exam.tries ? "Try again" : "Start"}
          </Link>
        )
      )}
    </li>
  );
}
