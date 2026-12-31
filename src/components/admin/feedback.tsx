"use client";

import { getFeedback, settleFeedback, type FeedbackStatus } from "@/lib/admin";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { PageTitle } from "./admin-nav";
import { useAction } from "./form";
import { dateTime } from "./names";
import { Loaded, useAdmin, useQuery } from "./use-admin";

const TABS: { status: FeedbackStatus; label: string; empty: string }[] = [
  { status: "open", label: "Open", empty: "No open feedback. Visitors can send some with the button at the bottom right of the site." },
  { status: "done", label: "Done", empty: "Nothing marked as done yet." },
];

export function FeedbackInbox() {
  const { params, set } = useQuery();
  const tab = TABS.find((t) => t.status === params.get("show")) ?? TABS[0];
  const feedback = useAdmin(tab.status, () => getFeedback(tab.status));
  const { run } = useAction();
  const settle = (id: number, status: FeedbackStatus) =>
    run(() => settleFeedback(id, status), { say: status === "done" ? "Marked as done." : "Opened again.", then: feedback.reload });

  return (
    <>
      <PageTitle title="Feedback" hint="Newest first, up to 200 messages.">
        <div role="group" aria-label="Which feedback" className="inline-flex gap-1 rounded-full bg-slate-200/70 p-1">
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
      <Loaded from={feedback}>
        {(messages) =>
          messages.length === 0 ? (
            <p className="surface p-10 text-center text-slate-600">{tab.empty}</p>
          ) : (
            <ul className="space-y-3">
              {messages.map((m) => (
                <li key={m.id} className="surface flex flex-wrap items-start justify-between gap-x-6 gap-y-4 p-5 sm:p-6">
                  <div className="min-w-0 flex-1 basis-72">
                    <p className="whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{m.message}</p>
                    <p className="mt-2 text-sm text-slate-600 [overflow-wrap:anywhere]">
                      {dateTime(m.created_at)}, {m.email ? <a href={`mailto:${m.email}`} className="font-bold text-ink underline underline-offset-2">{m.email}</a> : "a guest"}
                      {m.page && (
                        <>
                          , on{" "}
                          <a href={m.page} target="_blank" rel="noreferrer" className="font-bold text-ink underline underline-offset-2">
                            {m.page}
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <Button variant="outline" onClick={() => settle(m.id, tab.status === "open" ? "done" : "open")}>
                    {tab.status === "open" ? "Mark as done" : "Open again"}
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </Loaded>
    </>
  );
}
