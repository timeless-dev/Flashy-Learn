// The signs the mascots hold on the opening poster. A sign has a word on one side and its meaning on the other.
// It only ever turns onwards, and the side that faces away is repainted with the next word.

/** What is on both sides after a number of half turns. Neither side changes while it can be seen. */
export function signSides(turns: number, words: number) {
  return {
    word: Math.floor(turns / 2) % words,
    meaning: Math.floor(Math.max(0, turns - 1) / 2) % words,
    showsMeaning: turns % 2 === 1,
  };
}

/** Letter size, as a share of the sign's holder, that keeps a word on one line. Asian letters are twice as wide. */
export function signTextSize(text: string): number {
  const width = [...text].reduce((w, c) => w + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1 : 0.5), 0);
  return Math.min(17, 66 / width);
}
