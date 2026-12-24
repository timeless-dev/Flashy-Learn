"use client";

// Pronunciation playback: a real audio file when the card has one (uploaded to
// Supabase Storage), otherwise the browser's built-in text-to-speech.

let currentAudio: HTMLAudioElement | null = null;
/** Kept while they play: browsers can drop an utterance nothing refers to, and then "end" never fires. */
const queue: SpeechSynthesisUtterance[] = [];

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
  queue.length = 0;
}

/**
 * Splits long text at sentence ends. Some browsers stop a single utterance after about
 * 15 seconds, which would cut off exam lectures and dialogues.
 */
export function speechChunks(text: string, max = 80): string[] {
  const sentences = text.replace(/([.?!。？！]["”’')]*)\s+/g, "$1\n").split("\n");
  const chunks: string[] = [];
  for (const s of sentences) {
    const last = chunks[chunks.length - 1];
    if (last !== undefined && last.length + s.length < max) chunks[chunks.length - 1] = `${last} ${s}`;
    else chunks.push(s);
  }
  return chunks.map((c) => c.trim()).filter(Boolean);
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
  const voice = pickVoice(locale);
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    onEnd?.();
  };
  const utterances = speechChunks(text).map((chunk) => {
    const utter = new SpeechSynthesisUtterance(chunk);
    utter.lang = locale;
    utter.rate = rate;
    if (voice) utter.voice = voice;
    utter.onerror = finish;
    return utter;
  });
  if (!utterances.length) return finish();
  utterances[utterances.length - 1].onend = finish;
  queue.push(...utterances);
  for (const utter of utterances) window.speechSynthesis.speak(utter);
}

// Voices load asynchronously in Chrome; touch them early so the first click works.
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => window.speechSynthesis.getVoices());
}

/** Whether this device can read the language aloud. Waits briefly for voices to load. */
export async function hasVoice(locale: string): Promise<boolean> {
  if (!canSpeak()) return false;
  if (!window.speechSynthesis.getVoices().length) {
    await new Promise<void>((resolve) => {
      const done = () => resolve();
      window.speechSynthesis.addEventListener?.("voiceschanged", done, { once: true });
      window.setTimeout(done, 1200);
    });
  }
  return Boolean(pickVoice(locale));
}
