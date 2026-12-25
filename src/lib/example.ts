// The word a card teaches is marked with braces in the stored example: "Ich {stehe} um sieben {auf}."
// That finds it exactly in languages without spaces, or where the word changes form or splits.
// Examples without braces (Korean) are searched for the word itself.

/** Start and end of each marked part. */
export type ExampleMarks = [number, number][];

export function parseExample(raw: string | null | undefined): { example: string | null; example_marks: ExampleMarks | null } {
  if (!raw?.trim()) return { example: null, example_marks: null };
  const marks: ExampleMarks = [];
  let example = "";
  let at = 0;
  for (const m of raw.matchAll(/\{([^{}]*)\}/g)) {
    example += raw.slice(at, m.index);
    marks.push([example.length, example.length + m[1].length]);
    example += m[1];
    at = m.index + m[0].length;
  }
  return { example: example + raw.slice(at), example_marks: marks.length ? marks : null };
}

/** The example cut into the marked words and the text around them. */
export function clozeParts(example: string, marks: ExampleMarks): { text: string; blank: boolean }[] {
  const parts: { text: string; blank: boolean }[] = [];
  let at = 0;
  for (const [from, to] of marks) {
    if (from > at) parts.push({ text: example.slice(at, from), blank: false });
    parts.push({ text: example.slice(from, to), blank: true });
    at = to;
  }
  if (at < example.length) parts.push({ text: example.slice(at), blank: false });
  return parts;
}
