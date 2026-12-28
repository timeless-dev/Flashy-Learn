import { Fragment } from "react";
import { cn } from "@/lib/utils";
import { isKanaText, isPinyinText, plainText, rubyParts, wordsOf } from "@/lib/ruby";

/** A line never starts with one of these: they belong to the word before them. */
const TAIL = /^(?:[はがをにでともへのかねよやなだ]|から|まで|より|です|でした|だった|じゃ|ます|ません|ん|さん|くん|ちゃん|さま)(?:[、。！？」]|$)/;

const PARTICLE = /^(?:的|了|吗|呢|吧|啊|呀|嘛|过|着|地|得)(?:[，。！？”]|$)/;

/** May a line of Japanese or Chinese start with this word? */
export const breaksBefore = (word: string) => !TAIL.test(word) && !PARTICLE.test(plainText(word));

function Ruby({ text, plain }: { text: string; plain?: boolean }) {
  return rubyParts(text).map((p, i) =>
    p.ruby && !plain ? (
      <ruby key={i}>
        {p.text}
        {/* Pinyin is wider than its characters, so neighbours need some space. */}
        <rt className={cn("font-semibold leading-none opacity-75", isPinyinText(text) ? "px-[0.25em] text-[0.65em]" : "text-[0.5em]")}>{p.ruby}</rt>
      </ruby>
    ) : (
      <span key={i}>{p.text}</span>
    ),
  );
}

/**
 * Lesson text in the language being learned. Japanese gets the reading above its kanji, and may break between words only.
 * Chinese has its pinyin in a line of its own, so it only stands above the characters with `pinyin`, where there is no such line.
 */
export function ScriptText({ text, pinyin = false }: { text: string; pinyin?: boolean }) {
  const chinese = isPinyinText(text);
  if (!chinese && !isKanaText(text)) return text;
  const plain = chinese && !pinyin;
  // "after a noun + は" keeps its spaces, and breaks at them.
  if (/[A-Za-z]/.test(plainText(text))) return <Ruby text={text} plain={plain} />;
  return (
    <span className="break-keep wrap-break-word">
      {wordsOf(text).map((word, i) => (
        <Fragment key={i}>
          {i > 0 && breaksBefore(word) && <wbr />}
          <Ruby text={word} plain={plain} />
        </Fragment>
      ))}
    </span>
  );
}
