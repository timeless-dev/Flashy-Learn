"use client";

import { Volume2 } from "lucide-react";
import { useState } from "react";
import { useProgress } from "@/lib/progress/provider";
import { speak } from "@/lib/tts";
import { plainText } from "@/lib/ruby";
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
    sm: "h-8 min-w-8 rounded-full text-xs [&_svg]:size-4",
    md: "h-10 min-w-10 rounded-full text-sm [&_svg]:size-[18px]",
    lg: "h-14 min-w-14 rounded-full text-base [&_svg]:size-6",
  };

  return (
    <button
      type="button"
      aria-label={label ?? `Play pronunciation of ${/\{[^{}|]+\|/.test(text) ? plainText(text) : text}`}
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
        "inline-flex items-center justify-center gap-1.5 bg-candy px-2.5 font-bold text-ink transition hover:brightness-95 active:scale-95",
        playing && "ring-4 ring-candy/50",
        sizes[size],
        className,
      )}
    >
      <Volume2 className={cn(playing && "animate-pulse")} />
      {label && <span>{label}</span>}
    </button>
  );
}
