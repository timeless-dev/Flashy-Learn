/** What each figure means. The same words for us and for ad partners. */
const DEFINITIONS: [string, string][] = [
  ["Visitor", "One browser. The same person on a phone and a laptop counts as two."],
  ["Visit", "Pages opened with no more than 30 minutes between them. A long exam on one page can split a visit in two."],
  ["Page view", "One page opened."],
  ["New", "First ever visit falls in this month."],
  ["Returning", "Active in this month, and has visited on at least two different days up to the end of it. A visitor can be both new and returning."],
  ["Came back", "Of everyone first seen at least 1, 7 or 30 days before the month’s end, the share who visited again that many days later or more."],
  ["Active learner", "A signed-in account that studied in this month."],
];

export function Definitions() {
  return (
    <dl className="grid gap-x-8 gap-y-2 text-xs leading-relaxed text-slate-600 sm:grid-cols-2 print:grid-cols-2 print:gap-y-1 print:leading-snug">
      {DEFINITIONS.map(([word, meaning]) => (
        <div key={word}>
          <dt className="inline font-bold text-ink">{word}: </dt>
          <dd className="inline">{meaning}</dd>
        </div>
      ))}
    </dl>
  );
}
