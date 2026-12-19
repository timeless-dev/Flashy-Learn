"use client";

import { Volume2 } from "lucide-react";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { speak } from "@/lib/tts";
import { cn } from "@/lib/utils";
import { useLanguage } from "./language-context";

export function AudioButton({
  text,
  audioUrl,
  className,
  size = "md",
  label,
  slow = false,
  stopPropagation = true,
}: {
  text: string;
  audioUrl?: string | null;
  className?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
  slow?: boolean;
  stopPropagation?: boolean;
}) {
  const lang = useLanguage();
  const { settings } = useProgress();
  const [playing, setPlaying] = useState(false);

  const sizes = {
    sm: "h-8 min-w-8 rounded-lg text-xs [&_svg]:size-4",
    md: "h-10 min-w-10 rounded-xl text-sm [&_svg]:size-[18px]",
    lg: "h-14 min-w-14 rounded-2xl text-base [&_svg]:size-6",
  };

  return (
    <button
      type="button"
      aria-label={label ?? `Play pronunciation of ${text}`}
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
        setPlaying(true);
        speak(text, {
          locale: lang.tts_locale,
          rate: slow ? Math.max(0.5, settings.speechRate - 0.3) : settings.speechRate,
          audioUrl,
          onEnd: () => setPlaying(false),
        });
        window.setTimeout(() => setPlaying(false), 4000);
      }}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 border border-pink-200 bg-pink-50 px-2.5 font-semibold text-pink-600 transition hover:bg-pink-100 active:scale-95",
        playing && "ring-4 ring-pink-200/70",
        sizes[size],
        className,
      )}
    >
      <Volume2 className={cn(playing && "animate-pulse")} />
      {label && <span>{label}</span>}
    </button>
  );
}
