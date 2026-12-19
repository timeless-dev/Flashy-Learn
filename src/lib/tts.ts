"use client";

// Pronunciation playback: a real audio file when the card has one (uploaded to
// Supabase Storage), otherwise the browser's built-in text-to-speech.

let currentAudio: HTMLAudioElement | null = null;

function pickVoice(locale: string): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  const lang = locale.toLowerCase();
  const base = lang.split("-")[0];
  const matches = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(base));
  // Prefer natural / online voices, then exact locale.
  return (
    matches.find((v) => /natural|neural|online|google/i.test(v.name) && v.lang.toLowerCase().replace("_", "-") === lang) ??
    matches.find((v) => v.lang.toLowerCase().replace("_", "-") === lang) ??
    matches[0]
  );
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking() {
  if (typeof window === "undefined") return;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

export interface SpeakOptions {
  locale?: string;
  rate?: number;
  audioUrl?: string | null;
  onEnd?: () => void;
}

export function speak(text: string, { locale = "ko-KR", rate = 0.9, audioUrl, onEnd }: SpeakOptions = {}) {
  if (typeof window === "undefined") return;
  stopSpeaking();

  if (audioUrl) {
    const audio = new Audio(audioUrl);
    currentAudio = audio;
    audio.playbackRate = Math.max(0.5, Math.min(1.5, rate / 0.9));
    audio.onended = () => onEnd?.();
    audio.onerror = () => speak(text, { locale, rate, onEnd });
    audio.play().catch(() => speak(text, { locale, rate, onEnd }));
    return;
  }

  if (!canSpeak()) {
    onEnd?.();
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = locale;
  utter.rate = rate;
  const voice = pickVoice(locale);
  if (voice) utter.voice = voice;
  utter.onend = () => onEnd?.();
  utter.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utter);
}

// Voices load asynchronously in Chrome; touch them early so the first click works.
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => window.speechSynthesis.getVoices());
}
