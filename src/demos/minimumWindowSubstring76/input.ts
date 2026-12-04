/** Typed input for 76: two strings of English letters, the text to search and the pattern whose letters must all appear. */
export const INPUT_TEXT = "ADOBECODEBANC";

export const INPUT_PATTERN = "ABC";

/** Sixty letters is the longest text the row can show comfortably. */
export const MAX_TEXT = 60;

/** Twenty letters is the longest pattern the map can show comfortably. */
export const MAX_PATTERN = 20;

export function parseText(raw: string): string {
  const text = raw.trim();
  if (text.length === 0) throw new Error("Type the text to search.");
  if (text.length > MAX_TEXT) {
    throw new Error("The text is over " + String(MAX_TEXT) + " letters; shorten it.");
  }
  if (!/^[A-Za-z]+$/.test(text)) {
    throw new Error('"' + text + '" has something other than English letters.');
  }
  return text;
}

export function parsePattern(raw: string): string {
  const pattern = raw.trim();
  if (pattern.length === 0) throw new Error("Type the letters the window must contain.");
  if (pattern.length > MAX_PATTERN) {
    throw new Error("The pattern is over " + String(MAX_PATTERN) + " letters; shorten it.");
  }
  if (!/^[A-Za-z]+$/.test(pattern)) {
    throw new Error('"' + pattern + '" has something other than English letters.');
  }
  return pattern;
}

function pickLetter(random: () => number, alphabet: string): string {
  const index = Math.min(Math.floor(random() * alphabet.length), alphabet.length - 1);
  return alphabet.charAt(index);
}

function randomWord(random: () => number, alphabet: string, length: number): string {
  let word = "";
  for (let i = 0; i < length; i += 1) word += pickLetter(random, alphabet);
  return word;
}

/** Small texts over a few letters, so repeated letters, one-letter inputs and misses all come up. */
export function randomValues(random: () => number): Record<string, string> {
  const alphabet = "aAbBc";
  const textLength = 1 + Math.floor(random() * 10);
  const patternLength = 1 + Math.floor(random() * 4);
  return {
    text: randomWord(random, alphabet, textLength),
    pattern: randomWord(random, alphabet, patternLength),
  };
}
