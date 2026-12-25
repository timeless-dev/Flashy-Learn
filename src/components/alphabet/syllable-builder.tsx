"use client";

import { Blocks, Shuffle, Volume2 } from "lucide-react";
import { useState } from "react";
import { compose, decompose, FINALS, INITIALS, MEDIALS, romanizeSyllable } from "@/lib/hangul";
import { useProgress } from "@/lib/progress/provider";
import { speak } from "@/lib/tts";
import { cn, sample } from "@/lib/utils";
import { useLanguage } from "../language-context";
import { Button } from "../ui/button";

function Picker({
  label,
  items,
  value,
  onChange,
  color: tone,
}: {
  label: string;
  items: string[];
  value: string;
  onChange: (v: string) => void;
  color: string;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-bold text-ink">{label}</p>
      <div className="flex flex-wrap gap-1">
        {items.map((it) => (
          <button
            key={it || "none"}
            type="button"
            aria-pressed={value === it}
            onClick={() => onChange(it)}
            className={cn(
              "font-kr grid h-9 min-w-9 place-items-center rounded-lg px-1.5 text-base font-bold transition",
              value === it ? `${tone} text-ink` : "bg-slate-100 text-slate-600 hover:bg-slate-200",
            )}
          >
            {it || <span className="font-sans text-[10px]">none</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Hangul only: put letters together into a block and hear it. */
export function SyllableBuilder() {
  const language = useLanguage();
  const { settings } = useProgress();
  const [initial, setInitial] = useState("ㅎ");
  const [medial, setMedial] = useState("ㅏ");
  const [final, setFinal] = useState("ㄴ");
  const syllable = compose(initial, medial, final) ?? "";
  const parts = decompose(syllable);
  const vertical = ["ㅗ", "ㅛ", "ㅜ", "ㅠ", "ㅡ"].includes(medial);

  return (
    <section className="surface p-6 sm:p-8">
      <div className="flex items-center gap-2">
        <Blocks className="size-5 text-brand-600" />
        <h2 className="font-display uppercase text-ink text-3xl leading-none sm:text-4xl">Syllable builder</h2>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Combine letters into a block. {vertical ? "Horizontal vowels (ㅗ ㅜ ㅡ…) sit under the consonant." : "Vertical vowels (ㅏ ㅓ ㅣ…) sit to the right of the consonant."}
      </p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-3xl bg-lemon p-6">
          <span className="font-kr text-[7rem] font-black leading-none text-ink">{syllable}</span>
          <p className="mt-2 font-display text-2xl leading-none">{parts ? romanizeSyllable(parts) : ""}</p>
          <p className="font-kr mt-1 text-sm">
            <b>{initial}</b> + <b>{medial}</b>
            {final && (
              <>
                {" "}
                + <b>{final}</b>
              </>
            )}
          </p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => speak(syllable, { locale: language.tts_locale, rate: settings.speechRate })}>
              <Volume2 className="size-3.5" /> Listen
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setInitial(sample(INITIALS, 1)[0]);
                setMedial(sample(MEDIALS, 1)[0]);
                setFinal(Math.random() < 0.5 ? "" : sample(FINALS.filter(Boolean).slice(0, 16), 1)[0]);
              }}
            >
              <Shuffle className="size-3.5" /> Random
            </Button>
          </div>
        </div>
        <div className="space-y-4">
          <Picker label="First consonant" items={INITIALS} value={initial} onChange={setInitial} color="bg-pop-rose" />
          <Picker label="Vowel" items={MEDIALS} value={medial} onChange={setMedial} color="bg-leaf" />
          <Picker label="Final consonant (batchim)" items={FINALS} value={final} onChange={setFinal} color="bg-tangerine" />
        </div>
      </div>
    </section>
  );
}
