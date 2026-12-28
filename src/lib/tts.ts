"use client";

// Pronunciation playback: a real audio file when the card has one (uploaded to
// Supabase Storage), otherwise the browser's built-in text-to-speech.

import { plainText } from "./ruby.ts";

let currentAudio: HTMLAudioElement | null = null;
/** Kept while they play: browsers can drop an utterance nothing refers to, and then "end" never fires. */
const queue: SpeechSynthesisUtterance[] = [];

function pickVoice(locale: string): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  const lang = locale.toLowerCase();
  const base = lang.split("-")[0];
  const code = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-").replace(/^cmn/, "zh");
  // A Cantonese voice (zh-HK, yue) would read Mandarin words with other sounds.
  const matches = voices.filter((v) => code(v).startsWith(base) && !(base === "zh" && /hk|mo$/.test(code(v))));
  // Prefer natural / online voices, then exact locale.
  return (
    matches.find((v) => /natural|neural|online|google/i.test(v.name) && code(v) === lang) ??
    matches.find((v) => code(v) === lang) ??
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

// Speaker names in front of each line of an exam dialogue.
const SPEAKERS =
  /^[ \t]*(?:(?:男|女)(?:の人|の子|の学生|性|生|士)?|先生|学生|店員|客|医者|社員|課長|部長|司会|司会者|アナウンサー|レポーター|父|母|夫|妻|息子|娘|老师|顾客|服务员|主持人|记者|旁白|[A-ZＡ-Ｚ]|Hombre|Mujer|Chico|Chica|Niño|Niña|Locutor|Locutora|Presentador|Presentadora|Narrador|Narradora|Entrevistador|Entrevistadora|Mann|Frau|Junge|Mädchen|Sprecher|Sprecherin|Moderator|Moderatorin|Reporter|Reporterin)(?: ?[1-3A-C１-３])?[ \t]*[:：][ \t]*/gm;

/** An exam script without its speaker labels ("남자:", "女：", "Frau:"), ready to be read aloud. */
export function spokenText(text: string): string {
  const bare = /[가-힣]/.test(text) ? text.replace(/(남자|여자|남|여|[A-Z가-힣]{1,3})\s*[:：]\s*/g, " ") : text.replace(SPEAKERS, "");
  return bare.replace(/\s+/g, " ").trim();
}

/**
 * Splits long text at sentence ends. Some browsers stop a single utterance after about
 * 15 seconds, which would cut off exam lectures and dialogues. Japanese and Chinese have no
 * spaces and say more per character, so their pieces are shorter and may end at a comma.
 */
export function speechChunks(text: string, max = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text) && !/[가-힣]/.test(text) ? 45 : 80): string[] {
  const pieces = text
    .replace(/([.?!]["”’')]*)\s+/g, "$1\n")
    .replace(/([。？！]["”’')」』）]*)\s*/g, "$1\n")
    .split("\n")
    .flatMap((s) => (s.length > max ? s.split(/(?<=[、，；])/) : [s]));
  const chunks: string[] = [];
  for (const s of pieces) {
    const last = chunks[chunks.length - 1];
    if (last !== undefined && last.length + s.length < max) chunks[chunks.length - 1] = `${last}${/[。？！」』）、，；]$/.test(last) ? "" : " "}${s}`;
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
  const utterances = speechChunks(text.includes("\n") ? text : plainText(text)).map((chunk) => {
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
