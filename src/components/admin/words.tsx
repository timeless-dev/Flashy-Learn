"use client";

import { Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { getCategories, getWords, setWordHidden, type WordRow } from "@/lib/admin";
import { counted } from "@/lib/admin-figures";
import type { Language } from "@/lib/types";
import { Button } from "../ui/button";
import { Badge } from "../ui/primitives";
import { PageTitle } from "./admin-nav";
import { Pager, readPage, SearchBox, SELECT, useAction } from "./form";
import { Loaded, useAdmin, useQuery } from "./use-admin";
import { WordEditor } from "./word-form";

type Lang = Pick<Language, "code" | "name">;

/** The language in the address, or the first one. */
export function useLang(languages: Lang[], value: string | null) {
  return languages.find((l) => l.code === value) ?? languages[0];
}

export function Words({ languages }: { languages: Lang[] }) {
  const { params, set } = useQuery();
  const lang = useLang(languages, params.get("lang"));
  const edit = params.get("edit");

  if (!lang) return <p className="surface p-6 text-slate-700">Load the content files first. The README explains how.</p>;
  if (edit) {
    return (
      <WordEditor
        key={`${lang.code}|${edit}`}
        lang={lang}
        id={edit === "new" ? null : edit}
        fromReports={params.get("from") === "reports"}
        onOpen={(id) => set({ edit: id, from: null }, "push")}
        onClose={() => set({ edit: null, from: null })}
      />
    );
  }
  return <WordTable languages={languages} lang={lang} />;
}

function WordTable({ languages, lang }: { languages: Lang[]; lang: Lang }) {
  const { params, set } = useQuery();
  const search = params.get("q") ?? "";
  const topic = params.get("topic") ?? "";
  const level = params.get("level") ?? "";
  const hidden = params.get("hidden") === "yes";
  const page = readPage(params.get("page"));
  const words = useAdmin(JSON.stringify([lang.code, search, topic, level, hidden, page]), () =>
    getWords({ lang: lang.code, search, topic, level, hidden: hidden || null }, page),
  );
  const { data: categories } = useAdmin(`topics|${lang.code}`, () => getCategories(lang.code));
  const { run } = useAction();
  const filter = (patch: Record<string, string | null>) => set({ ...patch, page: null });
  const levelName = (slug: string | null) => categories?.levels.find((l) => l.slug === slug)?.name;

  const toggle = (w: WordRow, to: boolean, undo = true) =>
    run(() => setWordHidden(w.id, to), {
      say: to ? `${w.term} is hidden. Learners keep their progress on it.` : `${w.term} is back on the site.`,
      undo: undo ? () => toggle(w, !to, false) : undefined,
      site: true,
      then: words.reload,
    });

  return (
    <>
      <PageTitle title="Words">
        <Button variant="dark" onClick={() => set({ edit: "new" }, "push")}>
          <Plus className="size-4" /> Add a word
        </Button>
      </PageTitle>
      <div className="mb-3 flex flex-wrap gap-2">
        <select aria-label="Language" value={lang.code} onChange={(e) => filter({ lang: e.target.value, topic: null, level: null })} className={SELECT}>
          {languages.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
        <SearchBox label="Search word, meaning or reading" value={search} onSearch={(q) => filter({ q: q || null })} className="order-first w-full sm:order-none sm:w-80" />
        <select aria-label="Category" value={topic} onChange={(e) => filter({ topic: e.target.value || null })} className={`${SELECT} max-w-52`}>
          <option value="">All categories</option>
          {categories?.topics.map((t) => (
            <option key={t.id} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
        <select aria-label="Level" value={level} onChange={(e) => filter({ level: e.target.value || null })} className={SELECT}>
          <option value="">All levels</option>
          {categories?.levels.map((l) => (
            <option key={l.id} value={l.slug}>
              {l.name}
            </option>
          ))}
        </select>
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 px-2 text-sm font-bold text-ink">
          <input type="checkbox" checked={hidden} onChange={(e) => filter({ hidden: e.target.checked ? "yes" : null })} className="size-5 accent-ink" />
          Only hidden
        </label>
      </div>

      <Loaded from={words}>
        {({ rows, total }) => (
          <>
            <p aria-live="polite" className="mb-2 px-1 text-sm text-slate-600">
              {counted(total, "word")}
            </p>
            {rows.length === 0 ? (
              <p className="surface p-10 text-center text-slate-600">No words match.</p>
            ) : (
              <ul className="surface divide-y divide-slate-100">
                {rows.map((w) => (
                  <li key={w.id} className="flex items-center gap-3 py-2.5 pl-4 pr-2 sm:pl-6 sm:pr-4">
                    <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-4">
                      <p className="min-w-0 sm:w-2/5">
                        <span lang={lang.code} className="font-kr text-lg font-bold text-ink [overflow-wrap:anywhere]">
                          {w.term}
                        </span>{" "}
                        <span className="text-sm text-slate-600">{w.romanization ?? w.pronunciation}</span>
                      </p>
                      <p className="min-w-0 flex-1 text-sm text-slate-700">{w.meaning}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row">
                      {w.hidden && <Badge className="bg-pop-rose text-ink">Hidden</Badge>}
                      {levelName(w.level_slug) && <Badge className="bg-slate-100 text-slate-700">{levelName(w.level_slug)}</Badge>}
                    </div>
                    <div className="flex shrink-0">
                      <Button variant="ghost" size="icon" aria-label={`Edit ${w.term}`} title="Edit" onClick={() => set({ edit: w.id }, "push")}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={w.hidden ? `Show ${w.term} on the site` : `Hide ${w.term} from the site`} title={w.hidden ? "Show" : "Hide"} onClick={() => toggle(w, !w.hidden)}>
                        {w.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Pager page={page} total={total} onPage={(p) => set({ page: p ? String(p + 1) : null }, "push")} />
          </>
        )}
      </Loaded>
    </>
  );
}
