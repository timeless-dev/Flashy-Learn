"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getCategories, orderTopics, saveLevel, saveTopic, setTopicHidden, type AdminLevel, type AdminTopic, type TopicFields } from "@/lib/admin";
import { counted } from "@/lib/admin-figures";
import { COLORS, color } from "@/lib/colors";
import type { ColorKey, Language } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Badge } from "../ui/primitives";
import { PageTitle } from "./admin-nav";
import { ErrorNote, Field, INPUT, publish, SELECT, SubmitButton, useAction } from "./form";
import { Loaded, useAdmin, useQuery } from "./use-admin";
import { useLang } from "./words";

export function Categories({ languages }: { languages: Pick<Language, "code" | "name">[] }) {
  const { params, set } = useQuery();
  const lang = useLang(languages, params.get("lang"));
  const code = lang?.code ?? "";
  const loaded = useAdmin(code || null, () => getCategories(code));
  const [topic, setTopic] = useState<AdminTopic | "new" | null>(null);
  const [level, setLevel] = useState<AdminLevel | null>(null);
  const { busy, run } = useAction();

  if (!lang) return <p className="surface p-6 text-slate-700">Load the content files first. The README explains how.</p>;

  const move = (topics: AdminTopic[], from: number, by: number) => {
    const ids = topics.map((t) => t.id);
    ids.splice(from + by, 0, ...ids.splice(from, 1));
    run(() => orderTopics(code, ids).finally(loaded.reload), { site: true });
  };
  const toggle = (t: AdminTopic, to: boolean, undo = true) =>
    run(() => setTopicHidden(t.id, to), {
      say: to ? `${t.name} is hidden. Its words stay on the site.` : `${t.name} is back on the site.`,
      undo: undo ? () => toggle(t, !to, false) : undefined,
      site: true,
      then: loaded.reload,
    });

  return (
    <>
      <PageTitle title="Categories">
        <div className="flex flex-wrap gap-2">
          <select aria-label="Language" value={code} onChange={(e) => set({ lang: e.target.value })} className={SELECT}>
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
          <Button variant="dark" onClick={() => setTopic("new")}>
            <Plus className="size-4" /> Add a category
          </Button>
        </div>
      </PageTitle>
      <Loaded from={loaded}>
        {({ topics, levels }) => (
          <div className="grid items-start gap-3 lg:grid-cols-[1fr_360px]">
            <ol aria-label="Categories, in the order learners see them" className={cn("surface divide-y divide-slate-100", busy && "cursor-progress")}>
              {topics.map((t, i) => (
                <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 pl-4 pr-2 sm:flex-nowrap sm:pr-4">
                  <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-2xl text-xl", color(t.color).pop, t.hidden && "opacity-50")}>
                    {t.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2">
                      <span className="font-bold text-ink">{t.name}</span>
                      <span lang={code} className="font-kr text-sm text-slate-600">
                        {t.native_name}
                      </span>
                      {t.hidden && <Badge className="bg-pop-rose text-ink">Hidden</Badge>}
                    </p>
                    <Link href={`/admin/words?lang=${code}&topic=${t.slug}`} className="text-sm text-slate-600 underline underline-offset-2 hover:text-ink">
                      {counted(t.words, "word")}
                    </Link>
                  </div>
                  <div className="ml-auto flex shrink-0">
                    <Button variant="ghost" size="icon" aria-label={`Move ${t.name} up`} title="Move up" disabled={i === 0} onClick={() => move(topics, i, -1)}>
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={`Move ${t.name} down`} title="Move down" disabled={i === topics.length - 1} onClick={() => move(topics, i, 1)}>
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={`Edit ${t.name}`} title="Edit" onClick={() => setTopic(t)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label={t.hidden ? `Show ${t.name} on the site` : `Hide ${t.name} from the site`} title={t.hidden ? "Show" : "Hide"} onClick={() => toggle(t, !t.hidden)}>
                      {t.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </Button>
                  </div>
                </li>
              ))}
              {topics.length === 0 && <li className="p-10 text-center text-slate-600">No categories yet.</li>}
            </ol>
            <section className="surface p-5 sm:p-6">
              <h2 className="font-display text-2xl uppercase leading-none text-ink">Levels</h2>
              <p className="mt-1.5 text-sm text-slate-600">Exams depend on these, so only their name and description can change.</p>
              <ul className="mt-3 divide-y divide-slate-100">
                {levels.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold text-ink">{l.name}</span>
                      <span className="block text-sm text-slate-600">{counted(l.words, "word")}</span>
                    </span>
                    <Button variant="ghost" size="icon" aria-label={`Edit ${l.name}`} title="Edit" onClick={() => setLevel(l)}>
                      <Pencil className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </Loaded>
      {topic && (
        <TopicForm
          lang={code}
          topic={topic === "new" ? null : topic}
          onClose={() => {
            setTopic(null);
            // Somebody else may have changed it: the next look shows the newest version.
            loaded.reload();
          }}
          onSaved={() => {
            setTopic(null);
            loaded.reload();
          }}
        />
      )}
      {level && (
        <LevelForm
          level={level}
          onClose={() => setLevel(null)}
          onSaved={() => {
            setLevel(null);
            loaded.reload();
          }}
        />
      )}
    </>
  );
}

/** Saves a small form, keeping what was typed when it is refused. */
function useSave(save: () => Promise<unknown>, onSaved: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await save();
      await publish();
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return { busy, error, submit };
}

function TopicForm({ lang, topic, onClose, onSaved }: { lang: string; topic: AdminTopic | null; onClose: () => void; onSaved: () => void }) {
  const [value, setValue] = useState<TopicFields>({
    name: topic?.name ?? "",
    native_name: topic?.native_name ?? "",
    description: topic?.description ?? "",
    icon: topic?.icon ?? "",
    color: topic?.color ?? "violet",
  });
  const { busy, error, submit } = useSave(() => saveTopic(topic, lang, value), onSaved);
  const set = (key: keyof TopicFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue({ ...value, [key]: e.target.value });

  return (
    <Dialog title={topic ? "Edit category" : "New category"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name">{(p) => <input {...p} value={value.name} onChange={set("name")} required maxLength={60} autoComplete="off" className={cn(INPUT, "h-11")} />}</Field>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Field label="Name in the language">
            {(p) => <input {...p} lang={lang} value={value.native_name ?? ""} onChange={set("native_name")} maxLength={60} autoComplete="off" className={cn(INPUT, "font-kr h-11")} />}
          </Field>
          <Field label="Emoji">{(p) => <input {...p} value={value.icon ?? ""} onChange={set("icon")} maxLength={16} autoComplete="off" className={cn(INPUT, "h-11 text-center text-xl")} />}</Field>
        </div>
        <Field label="Description">{(p) => <textarea {...p} rows={2} value={value.description ?? ""} onChange={set("description")} maxLength={300} className={cn(INPUT, "py-2.5")} />}</Field>
        <fieldset>
          <legend className="text-sm font-bold text-ink">Colour</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(COLORS) as ColorKey[]).map((c) => (
              <label key={c} title={c} className={cn("size-9 cursor-pointer rounded-full has-focus-visible:outline-3 has-focus-visible:outline-offset-2", COLORS[c].pop, value.color === c && "ring-3 ring-ink ring-offset-2 ring-offset-card")}>
                <input type="radio" name="color" value={c} aria-label={c} checked={value.color === c} onChange={() => setValue({ ...value, color: c })} className="sr-only" />
              </label>
            ))}
          </div>
        </fieldset>
        {error && <ErrorNote>{error}</ErrorNote>}
        <SubmitButton busy={busy}>{topic ? "Save category" : "Add category"}</SubmitButton>
      </form>
    </Dialog>
  );
}

function LevelForm({ level, onClose, onSaved }: { level: AdminLevel; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(level.name);
  const [description, setDescription] = useState(level.description ?? "");
  const { busy, error, submit } = useSave(() => saveLevel(level.id, name, description), onSaved);
  return (
    <Dialog title="Edit level" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name">{(p) => <input {...p} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="off" className={cn(INPUT, "h-11")} />}</Field>
        <Field label="Description">{(p) => <textarea {...p} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} className={cn(INPUT, "py-2.5")} />}</Field>
        {error && <ErrorNote>{error}</ErrorNote>}
        <SubmitButton busy={busy}>Save level</SubmitButton>
      </form>
    </Dialog>
  );
}
