/** Typed input for 72: two words, lowercase letters only, at most twelve letters each. */
export const INPUT_WORD1 = "horse";
export const INPUT_WORD2 = "ros";

/** Twelve letters is what the grid holds, so longer words are refused. */
export const MAX_LEN = 12;

export function parseWord(raw: string, label: string): string {
  const text = raw.trim();
  if (text.length > MAX_LEN) {
    throw new Error(
      label +
        " is " +
        String(text.length) +
        " letters long; the grid holds at most " +
        String(MAX_LEN) +
        ".",
    );
  }
  if (!/^[a-z]*$/.test(text)) {
    throw new Error(label + ' must use only lowercase letters a to z, but it is "' + text + '".');
  }
  return text;
}

/** Short words over a small alphabet, so repeated letters and equal words both turn up. */
function randomWord(random: () => number): string {
  const length = Math.floor(random() * 8);
  let text = "";
  for (let i = 0; i < length; i += 1) {
    text += "abc"[Math.floor(random() * 3)];
  }
  return text;
}

export function randomValues(random: () => number): Record<string, string> {
  const word1 = randomWord(random);
  const roll = random();
  if (roll < 0.15) return { word1, word2: word1 };
  if (roll < 0.25) return { word1, word2: "" };
  return { word1, word2: randomWord(random) };
}
