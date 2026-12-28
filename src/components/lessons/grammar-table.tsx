"use client";

import { useProgress } from "@/lib/progress/provider";
import { ScriptText } from "../script-text";

/** The forms of a rule side by side. */
export function GrammarTable({ table }: { table: { head: string[]; rows: string[][] } }) {
  const pinyin = useProgress().settings.romanization !== "never";
  return (
    <div className="overflow-x-auto rounded-3xl bg-card">
      <table className="font-kr w-full text-left text-[15px] leading-snug text-ink">
        <thead>
          <tr className="border-b-2 border-ink/10">
            {table.head.map((h, i) => (
              <th key={i} scope="col" className="px-4 py-3 text-sm font-bold text-slate-600"><ScriptText text={h} pinyin={pinyin} /></th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {table.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={j ? "px-4 py-3 font-bold" : "px-4 py-3 font-medium"}><ScriptText text={c} pinyin={pinyin} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
