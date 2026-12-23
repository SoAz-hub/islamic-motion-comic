export const MAX_CHARS = 60;

/** Pecahkan ayat panjang pada tanda baca atau perkataan supaya subtitle tidak melebihi dua baris. */
export const splitSubtitle = (text: string, max = MAX_CHARS): string[] => {
  if (text.length <= max) return [text];
  const parts = Math.ceil(text.length / max);
  const ideal = text.length / parts;
  let best = -1;
  let bestScore = Infinity;
  for (let i = 1; i < text.length - 1; i++) {
    if (text[i] !== " " || i > max) continue;
    const punctuation = /[.,!?;:]/.test(text[i - 1]!);
    const score = Math.abs(i - ideal) - (punctuation ? 22 : 0);
    if (score < bestScore) [best, bestScore] = [i, score];
  }
  if (best < 0) return [text];
  return [text.slice(0, best), ...splitSubtitle(text.slice(best + 1), max)];
};

/** Bahagikan tempoh dialog mengikut panjang setiap bahagian. */
export const timeSubtitle = (text: string, duration: number) => {
  const chunks = splitSubtitle(text);
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  let used = 0;
  return chunks.map((chunk) => {
    const from = Math.round((used / total) * duration);
    used += chunk.length;
    return {text: chunk, from, to: Math.round((used / total) * duration)};
  });
};
