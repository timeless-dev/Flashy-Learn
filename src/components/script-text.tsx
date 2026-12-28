import { Fragment } from "react";
import { isKanaText, plainText, rubyParts } from "@/lib/ruby";

/** A line never starts with one of these: they belong to the word before them. */
const TAIL = /^(?:[はがをにでともへのかねよやなだ]|から|まで|より|です|でした|だった|じゃ|ます|ません|ん|さん|くん|ちゃん|さま)(?:[、。！？」]|$)/;

/** May a line of Japanese start with this word? */
export const breaksBefore = (word: string) => !TAIL.test(word);

function Ruby({ text }: { text: string }) {
  return rubyParts(text).map((p, i) =>
    p.ruby ? (
      <ruby key={i}>
        {p.text}
        <rt className="text-[0.5em] font-semibold leading-none opacity-75">{p.ruby}</rt>
      </ruby>
    ) : (
      <span key={i}>{p.text}</span>
    ),
  );
}

// Words are apart in the lessons; after 。 and 、 there may be no space.
const words = (text: string) => text.replace(/([、。！？」])(?=[^\s、。！？」])/g, "$1 ").trim().split(/\s+/);

/** Lesson text in the language being learned. Japanese gets the reading above its kanji, and may break between words only. */
export function ScriptText({ text }: { text: string }) {
  if (!isKanaText(text)) return text;
  // "after a noun + は" keeps its spaces, and breaks at them.
  if (/[A-Za-z]/.test(plainText(text))) return <Ruby text={text} />;
  return (
    <span className="break-keep wrap-break-word">
      {words(text).map((word, i) => (
        <Fragment key={i}>
          {i > 0 && breaksBefore(word) && <wbr />}
          <Ruby text={word} />
        </Fragment>
      ))}
    </span>
  );
}
