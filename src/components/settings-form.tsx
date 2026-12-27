"use client";

import { Cloud, HardDrive, LogIn, LogOut, RotateCcw, Volume2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { localStore } from "@/lib/progress/local-store";
import { GREETINGS } from "@/lib/modes";
import { useProgress } from "@/lib/progress/provider";
import type { Direction, RomanizationMode, Settings } from "@/lib/progress/types";
import { DEFAULT_SETTINGS } from "@/lib/progress/types";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { speak } from "@/lib/tts";
import { useStoredString } from "@/lib/use-stored";
import { cn } from "@/lib/utils";
import { CHOICE_KEY, setVisitChoice, VISITOR_KEY } from "@/lib/visit-choice";
import { LAST_LANG_KEY } from "./language-context";
import { Button, buttonVariants } from "./ui/button";

/** The voice the test button plays, per language. */
const VOICES: Record<string, string> = { ko: "ko-KR", ja: "ja-JP", zh: "zh-CN", es: "es-ES", de: "de-DE" };

function Row({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="max-w-md">
        <p className="text-sm font-bold text-ink">{title}</p>
        {hint && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full bg-slate-100 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-3.5 py-2 text-xs font-bold transition",
            value === o.value ? "bg-ink text-cream" : "text-slate-600 hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-7 w-12 rounded-full transition", checked ? "bg-brand-600" : "bg-slate-300")}
    >
      <span className={cn("absolute top-1 size-5 rounded-full bg-card shadow transition-all", checked ? "left-6" : "left-1")} />
    </button>
  );
}

export function SettingsForm() {
  const last = useStoredString(LAST_LANG_KEY);
  const lang = last && VOICES[last] ? last : "ko";
  const { settings, updateSettings, user, signOut, store, notifyChange } = useProgress();
  const visitor = useStoredString(VISITOR_KEY);
  const counted = useStoredString(CHOICE_KEY) !== "no" && visitor !== null;
  const [confirmReset, setConfirmReset] = useState(false);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => updateSettings({ [k]: v } as Partial<Settings>);

  return (
    <div className="space-y-6">
      <section className="surface overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          {user ? <Cloud className="size-5 text-brand-600" /> : <HardDrive className="size-5 text-slate-500" />}
          <div className="flex-1">
            <p className="text-sm font-bold text-ink">{user ? user.email : "Guest mode"}</p>
            <p className="text-xs text-slate-500">
              {user
                ? "Your progress syncs to your account on every device."
                : isSupabaseConfigured
                  ? "Progress is saved in this browser only. Sign in to back it up — your guest progress comes with you."
                  : "Progress is saved in this browser. Accounts turn on once Supabase is connected."}
            </p>
          </div>
          {user ? (
            <Button variant="outline" size="sm" onClick={() => signOut()}>
              <LogOut className="size-3.5" /> Sign out
            </Button>
          ) : (
            isSupabaseConfigured && (
              <Link href="/login?next=/settings" className={buttonVariants({ size: "sm", variant: "dark" })}>
                <LogIn className="size-3.5" /> Sign in
              </Link>
            )
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-2 px-1 font-display uppercase text-ink text-2xl leading-none">Daily rhythm</h2>
        <div className="surface divide-y divide-slate-100">
          <Row title="Daily goal" hint="Reviews and quiz answers per day. Small and steady beats long and rare — 15 to 30 minutes a day works best.">
            <Segmented
              label="Daily goal"
              value={settings.dailyGoal}
              onChange={(v) => set("dailyGoal", v)}
              options={[10, 20, 30, 50, 100].map((n) => ({ value: n, label: String(n) }))}
            />
          </Row>
          <Row title="New words per day" hint="Each new word creates reviews for the following days. 10 a day ≈ 3,000 words a year without overload.">
            <Segmented
              label="New words per day"
              value={settings.newPerDay}
              onChange={(v) => set("newPerDay", v)}
              options={[5, 10, 15, 20, 30].map((n) => ({ value: n, label: String(n) }))}
            />
          </Row>
          <Row title="Session length" hint="Cards per flashcard session. Shorter sessions keep focus high.">
            <Segmented
              label="Session length"
              value={settings.sessionSize}
              onChange={(v) => set("sessionSize", v)}
              options={[10, 20, 30, 50].map((n) => ({ value: n, label: String(n) }))}
            />
          </Row>
        </div>
      </section>

      <section>
        <h2 className="mb-2 px-1 font-display uppercase text-ink text-2xl leading-none">Flashcards</h2>
        <div className="surface divide-y divide-slate-100">
          <Row
            title="Card direction"
            hint="Recognition (new word → meaning) is easier. Production (meaning → new word) is harder but builds speaking recall faster."
          >
            <Segmented<Direction>
              label="Card direction"
              value={settings.direction}
              onChange={(v) => set("direction", v)}
              options={[
                { value: "recognition", label: "Recognise" },
                { value: "production", label: "Produce" },
                { value: "mixed", label: "Mixed" },
              ]}
            />
          </Row>
          <Row title="Romanization" hint="Korean, Japanese and Chinese words in Latin letters. On from the start to help you read. Once you know the script, try “after reveal”: you’ll read faster without it.">
            <Segmented<RomanizationMode>
              label="Romanization"
              value={settings.romanization}
              onChange={(v) => set("romanization", v)}
              options={[
                { value: "always", label: "Always" },
                { value: "after-reveal", label: "After reveal" },
                { value: "never", label: "Never" },
              ]}
            />
          </Row>
        </div>
      </section>

      <section>
        <h2 className="mb-2 px-1 font-display uppercase text-ink text-2xl leading-none">Audio</h2>
        <div className="surface divide-y divide-slate-100">
          <Row title="Play audio automatically" hint="Hearing each word as you see it links sound and spelling (dual coding).">
            <Toggle label="Play audio automatically" checked={settings.autoplayAudio} onChange={(v) => set("autoplayAudio", v)} />
          </Row>
          <Row title="Speech speed" hint="Uses your device's built-in voice when a recording isn't available.">
            <div className="flex items-center gap-2">
              <Segmented
                label="Speech speed"
                value={settings.speechRate}
                onChange={(v) => set("speechRate", v)}
                options={[
                  { value: 0.7, label: "Slow" },
                  { value: 0.9, label: "Normal" },
                  { value: 1.1, label: "Fast" },
                ]}
              />
              <Button variant="ghost" size="icon" aria-label="Test voice" onClick={() => speak(GREETINGS[lang], { locale: VOICES[lang], rate: settings.speechRate })}>
                <Volume2 className="size-4" />
              </Button>
            </div>
          </Row>
        </div>
      </section>

      {isSupabaseConfigured && (
        <section>
          <h2 className="mb-2 px-1 font-display uppercase text-ink text-2xl leading-none">Privacy</h2>
          <div className="surface divide-y divide-slate-100">
            <Row
              title="Count my visits"
              hint="We save a random ID with your visit times, pages per visit, country, device type, languages and the site you came from. It isn't linked to your name or account. Google Analytics counts visits for us too, with its own cookies. We may share totals with ad partners. Turning this off stops both and removes their IDs from this browser."
            >
              <Toggle
                label="Count my visits"
                checked={counted}
                onChange={(on) => {
                  if (!setVisitChoice(on)) toast.error("Your browser doesn't let us save this choice.");
                }}
              />
            </Row>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 px-1 font-display uppercase text-ink text-2xl leading-none">Reset</h2>
        <div className="surface divide-y divide-slate-100">
          <Row title="Restore default settings">
            <Button variant="outline" size="sm" onClick={() => updateSettings(DEFAULT_SETTINGS)}>
              <RotateCcw className="size-3.5" /> Restore
            </Button>
          </Row>
          {store.kind === "local" && (
            <Row title="Erase progress on this device" hint="Deletes every review, streak and score saved in this browser. This cannot be undone.">
              {confirmReset ? (
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      localStore.clearProgress();
                      notifyChange();
                      setConfirmReset(false);
                      toast.success("Progress erased");
                    }}
                  >
                    Erase everything
                  </Button>
                </div>
              ) : (
                <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
                  Erase…
                </Button>
              )}
            </Row>
          )}
        </div>
      </section>
    </div>
  );
}
