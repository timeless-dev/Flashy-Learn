"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CHANGED, getCategories, getSameTerm, getWord, resolveReports, saveWord, type AdminLevel, type AdminTopic, type Word, type WordFields } from "@/lib/admin";
import { cardIssues } from "@/lib/card-rules";
import type { CardType, Language } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Confirm } from "./confirm";
import { ErrorNote, Field, INPUT, publish, SubmitButton, useAction } from "./form";
import { Loaded, useAdmin } from "./use-admin";

type Lang = Pick<Language, "code" | "name">;
type TextField = Exclude<keyof WordFields, "type" | "level_slug" | "topic_slugs">;

const EMPTY: WordFields = {
  type: "word",
  term: "",
  meaning: "",
  romanization: null,
  pronunciation: null,
  ipa: null,
  part_of_speech: null,
  example: null,
  example_romanization: null,
  example_translation: null,
  mnemonic: null,
  notes: null,
  level_slug: null,
  topic_slugs: [],
};

/** Each language uses some fields its own way. */
const LABELS: Record<string, Partial<Record<TextField, [label: string, hint?: string]>>> = {
  ja: {
    pronunciation: ["Reading in kana", "Only needed when the word has kanji."],
    example_romanization: ["Example in kana", "Hiragana or katakana, with a space between words."],
  },
  zh: { romanization: ["Pinyin", "With tone marks: péngyou."], example_romanization: ["Example in pinyin"] },
  es: { romanization: ["Other forms", "A verb’s or noun’s forms: soy, fui, sido."] },
  de: { romanization: ["Other forms", "A noun’s plural or a verb’s forms: die Hunde."] },
};
const BRACES = "Put {braces} around the word where it appears.";

/** Unsaved words, for whoever leaves by the menu or the Back button. Gone when the tab closes. */
const drafts = new Map<string, WordFields>();
const draftKey = (lang: string, word: Word | null) => (word ? `${word.id}|${word.updated_at}` : `new|${lang}`);

export function WordEditor({ lang, id, fromReports, onOpen, onClose }: { lang: Lang; id: string | null; fromReports: boolean; onOpen: (id: string) => void; onClose: () => void }) {
  const loaded = useAdmin(`${id ?? "new"}|${lang.code}`, async () => {
    const [word, categories] = await Promise.all([id ? getWord(id) : null, getCategories(lang.code)]);
    return { word, ...categories };
  });
  const router = useRouter();
  const [dirty, setDirty] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [fixed, setFixed] = useState(false);
  const { busy, run } = useAction();

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Opened from the reports page: that is also where to return to.
  const back = () => (fromReports ? router.push("/admin/reports") : onClose());
  const word = loaded.data?.word ?? null;
  const forget = () => drafts.delete(draftKey(lang.code, word));

  const unsaved = useRef(false);
  useEffect(() => {
    unsaved.current = dirty;
  }, [dirty]);
  useEffect(
    () => () => {
      if (unsaved.current) toast("Your changes to a word aren’t saved yet.", { description: "They’re kept in this tab. Open the word again to finish." });
    },
    [],
  );

  return (
    <div className="mx-auto max-w-3xl">
      <Button variant="ghost" className="-ml-3 mb-3" onClick={() => (dirty ? setLeaving(true) : back())}>
        <ArrowLeft className="size-4" /> {fromReports ? "Reports" : "Words"}
      </Button>
      <h1 className="font-display mb-5 text-4xl uppercase leading-none text-ink">{id ? "Edit word" : `New ${lang.name} word`}</h1>
      {fixed && id ? (
        <div className="surface p-6">
          <p className="font-medium text-ink">Saved. Is everything learners reported about this word fixed now?</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="dark" size="lg" disabled={busy} onClick={() => run(() => resolveReports(id, "fixed"), { say: "Reports marked as fixed.", then: back })}>
              Mark reports as fixed
            </Button>
            <Button variant="outline" size="lg" onClick={back}>
              Not yet
            </Button>
          </div>
        </div>
      ) : (
        <Loaded from={loaded}>
          {({ topics, levels }) => (
            <WordForm
              // A newer version fills the form again.
              key={word?.updated_at ?? "new"}
              lang={lang}
              word={word}
              topics={topics}
              levels={levels}
              onDirty={setDirty}
              onNewer={() => {
                forget();
                setDirty(false);
                loaded.reload();
              }}
              onOpen={onOpen}
              onSaved={() => {
                forget();
                unsaved.current = false;
                setDirty(false);
                if (fromReports) setFixed(true);
                else onClose();
              }}
            />
          )}
        </Loaded>
      )}
      {leaving && (
        <Confirm title="Leave without saving?" action="Leave" busy={false} onClose={() => setLeaving(false)}
          onConfirm={() => {
            forget();
            unsaved.current = false;
            back();
          }}
        >
          What you changed in this word will be lost.
        </Confirm>
      )}
    </div>
  );
}

function WordForm({
  lang,
  word,
  topics,
  levels,
  onDirty,
  onNewer,
  onOpen,
  onSaved,
}: {
  lang: Lang;
  word: Word | null;
  topics: AdminTopic[];
  levels: AdminLevel[];
  onDirty: (v: boolean) => void;
  onNewer: () => void;
  onOpen: (id: string) => void;
  onSaved: () => void;
}) {
  const key = draftKey(lang.code, word);
  const saved = () => {
    const from: WordFields = word ?? EMPTY;
    return Object.fromEntries(Object.keys(EMPTY).map((k) => [k, from[k as keyof WordFields]])) as unknown as WordFields;
  };
  const [value, setValue] = useState<WordFields>(() => drafts.get(key) ?? saved());
  const [restored, setRestored] = useState(() => drafts.has(key));
  useEffect(() => {
    if (drafts.has(key)) onDirty(true);
  }, [key, onDirty]);
  const [tried, setTried] = useState(false);
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const issues: { field: string; problem: string }[] = cardIssues(value, lang.code);
  if (!value.term.trim()) issues.unshift({ field: "term", problem: "Fill in the word." });
  if (!value.meaning.trim()) issues.unshift({ field: "meaning", problem: "Fill in the meaning." });
  // A field isn't wrong while it is still being filled in for the first time.
  const problem = (f: string) => (tried || left.has(f) ? (issues.find((i) => i.field === f)?.problem ?? null) : null);

  const [term, setTerm] = useState(value.term.trim());
  useEffect(() => {
    const t = setTimeout(() => setTerm(value.term.trim()), 400);
    return () => clearTimeout(t);
  }, [value.term]);
  const same = useAdmin(term && term !== word?.term ? `same|${term}` : null, () => getSameTerm(lang.code, term, word?.id ?? null)).data;

  function set<K extends keyof WordFields>(field: K, v: WordFields[K]) {
    const next = { ...value, [field]: v };
    setValue(next);
    drafts.set(key, next);
    onDirty(true);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setTried(true);
    if (issues.length) {
      // Once the marks are on the page, go to the first one.
      setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await saveWord(lang.code, value, word);
      await publish();
      toast.success(word ? `Saved ${value.term.trim()}.` : `Added ${value.term.trim()}.`);
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  function text(key: TextField, label: string, { hint, area, own, className }: { hint?: string; area?: boolean; own?: boolean; className?: string } = {}) {
    const [name, note] = LABELS[lang.code]?.[key] ?? [label, hint];
    const shared = {
      value: value[key] ?? "",
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key, e.target.value),
      onBlur: () => setLeft((s) => (s.has(key) ? s : new Set(s).add(key))),
      lang: own ? lang.code : undefined,
      autoComplete: "off",
    };
    return (
      <Field label={name} hint={note} error={problem(key)} className={className}>
        {(p) => (area ? <textarea {...p} {...shared} rows={2} className={cn(INPUT, "field-sizing-content min-h-20 py-2.5 leading-relaxed", own && "font-kr")} /> : <input {...p} {...shared} className={cn(INPUT, "h-11", own && "font-kr")} />)}
      </Field>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      {restored && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-lemon/50 px-4 py-3 text-sm text-ink">
          These are the changes you hadn’t saved yet.
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              drafts.delete(key);
              setValue(saved());
              setRestored(false);
              onDirty(false);
            }}
          >
            Discard them
          </Button>
        </div>
      )}
      <Group title="The word">
        {text("term", "Word", { own: true })}
        {text("meaning", "Meaning in English", { hint: "Separate meanings with a comma or semicolon." })}
        {same && same.length > 0 && term === value.term.trim() && (
          <div role="status" className="rounded-2xl bg-lemon/50 px-4 py-3 text-sm leading-relaxed text-ink sm:col-span-2">
            {term} is already in {lang.name}:{" "}
            {same.map((s, i) => (
              <span key={s.id}>
                {i > 0 && ", "}
                {word ? (
                  <b>{s.meaning}</b>
                ) : (
                  <button type="button" onClick={() => onOpen(s.id)} className="font-bold underline underline-offset-2">
                    {s.meaning}
                  </button>
                )}
              </span>
            ))}
            . You can still save it if this one means something else.
          </div>
        )}
        {text("romanization", "Romanization")}
        {text("pronunciation", "Pronunciation", { hint: "Only when it sounds different from its spelling.", own: true })}
        {text("ipa", "IPA")}
        {text("part_of_speech", "Part of speech", { hint: "Such as noun, verb or adjective." })}
      </Group>

      <Group title="Example">
        {text("example", "Sentence", { area: true, own: true, className: "sm:col-span-2", hint: lang.code === "ko" ? "Wordopus finds the word by itself. Use {braces} only if it marks the wrong part." : BRACES })}
        {text("example_romanization", "Sentence in Latin letters", { area: true, own: lang.code === "ja" })}
        {text("example_translation", "Sentence in English", { area: true })}
      </Group>

      <Group title="Help to remember">
        {text("mnemonic", "Memory tip", { area: true })}
        {text("notes", "Notes", { area: true })}
      </Group>

      <Group title="Where it belongs">
        <Field label="Kind">
          {(p) => (
            <select {...p} value={value.type} onChange={(e) => set("type", e.target.value as CardType)} className={cn(INPUT, "h-11")}>
              <option value="word">Word</option>
              <option value="phrase">Phrase</option>
              <option value="grammar">Grammar</option>
            </select>
          )}
        </Field>
        <Field label="Level">
          {(p) => (
            <select {...p} value={value.level_slug ?? ""} onChange={(e) => set("level_slug", e.target.value || null)} className={cn(INPUT, "h-11")}>
              <option value="">No level</option>
              {levels.map((l) => (
                <option key={l.id} value={l.slug}>
                  {l.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-bold text-ink">Categories</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {topics.map((t) => {
              const on = value.topic_slugs.includes(t.slug);
              return (
                <label key={t.id} className={cn("inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium has-focus-visible:outline-3 has-focus-visible:outline-offset-2", on ? "bg-ink text-cream" : "bg-slate-100 text-ink hover:bg-slate-200")}>
                  <input type="checkbox" checked={on} onChange={() => set("topic_slugs", on ? value.topic_slugs.filter((s) => s !== t.slug) : [...value.topic_slugs, t.slug])} className="sr-only" />
                  {t.icon && <span aria-hidden>{t.icon}</span>} {t.name}
                  {t.hidden && " (hidden)"}
                </label>
              );
            })}
          </div>
        </fieldset>
      </Group>

      <div className="surface space-y-4 p-5 sm:p-6">
        {error && (
          <ErrorNote>
            {error}
            {error === CHANGED && (
              <>
                {" "}
                Your text is still here. Copy what you want to keep before you load the newer version.
                <Button variant="dark" size="sm" className="mt-3 flex" onClick={onNewer}>
                  Load the newer version
                </Button>
              </>
            )}
          </ErrorNote>
        )}
        {tried && issues.length > 0 && <ErrorNote>{issues.length === 1 ? "One field needs fixing" : `${issues.length} things need fixing`} before this can be saved.</ErrorNote>}
        <SubmitButton busy={busy}>{word ? "Save word" : "Add word"}</SubmitButton>
      </div>
    </form>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface p-5 sm:p-6">
      <h2 className="font-display mb-4 text-2xl uppercase leading-none text-ink">{title}</h2>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
