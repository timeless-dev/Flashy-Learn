"use client";

import Link from "next/link";
import { getReports, resolveReports, type ReportStatus } from "@/lib/admin";
import { counted } from "@/lib/admin-figures";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "../ui/button";
import { Badge } from "../ui/primitives";
import { PageTitle } from "./admin-nav";
import { useAction } from "./form";
import { dateOnly, languageName, REASONS } from "./names";
import { Loaded, useAdmin, useQuery } from "./use-admin";

const TABS: { status: ReportStatus; label: string; empty: string }[] = [
  { status: "open", label: "Open", empty: "No open reports. Learners can send one from any flashcard or word list." },
  { status: "fixed", label: "Fixed", empty: "No reports marked as fixed yet." },
  { status: "dismissed", label: "Dismissed", empty: "No dismissed reports." },
];

export function Reports() {
  const { params, set } = useQuery();
  const tab = TABS.find((t) => t.status === params.get("show")) ?? TABS[0];
  const reports = useAdmin(tab.status, () => getReports(tab.status));
  const { run } = useAction();
  const settle = (id: string, status: "fixed" | "dismissed") =>
    run(() => resolveReports(id, status), { say: status === "fixed" ? "Reports marked as fixed." : "Reports dismissed.", then: reports.reload });

  return (
    <>
      <PageTitle title="Reports">
        <div role="group" aria-label="Which reports" className="inline-flex gap-1 rounded-full bg-slate-200/70 p-1">
          {TABS.map((t) => (
            <button
              key={t.status}
              type="button"
              aria-pressed={t === tab}
              onClick={() => set({ show: t.status === "open" ? null : t.status })}
              className={cn("h-9 rounded-full px-4 text-sm font-bold transition", t === tab ? "bg-ink text-cream" : "text-slate-700 hover:text-ink")}
            >
              {t.label}
            </button>
          ))}
        </div>
      </PageTitle>
      <Loaded from={reports}>
        {(words) =>
          words.length === 0 ? (
            <p className="surface p-10 text-center text-slate-600">{tab.empty}</p>
          ) : (
            <ul className="space-y-3">
              {words.map((w) => (
                <li key={w.card_id} className="surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
                    <div className="min-w-0">
                      <h2 className="flex flex-wrap items-center gap-2">
                        <span lang={w.language_code} className="font-kr text-2xl font-bold text-ink">
                          {w.term}
                        </span>
                        {w.hidden && <Badge className="bg-pop-rose text-ink">Hidden</Badge>}
                      </h2>
                      <p className="text-sm text-slate-700">
                        {w.meaning} ({languageName(w.language_code)}), {counted(w.count, "report")}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/words?lang=${w.language_code}&edit=${w.card_id}${tab.status === "open" ? "&from=reports" : ""}`} className={buttonVariants({ variant: "dark" })}>
                        Edit word
                      </Link>
                      {tab.status === "open" && (
                        <>
                          <Button variant="outline" onClick={() => settle(w.card_id, "fixed")}>
                            Mark as fixed
                          </Button>
                          <Button variant="ghost" onClick={() => settle(w.card_id, "dismissed")}>
                            Dismiss
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
                    {w.reports.map((r, i) => (
                      <li key={i} className="py-2.5 text-sm">
                        <span className="font-bold text-ink">{REASONS[r.reason]}</span> <span className="text-slate-600">{dateOnly(r.created_at)}</span>
                        {r.note && <p className="mt-0.5 whitespace-pre-wrap text-slate-700 [overflow-wrap:anywhere]">{r.note}</p>}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
    </>
  );
}
