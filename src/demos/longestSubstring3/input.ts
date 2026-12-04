/** Typed input for 3: the string to walk. */
export const INPUT_TEXT = "abcabcbb";

/** The walk is one beat per character, so a short string is the whole picture. */
export const MAX_LENGTH = 10;

/** One beat per character, plus one for each time the left edge jumps. */
export const MAX_STEPS = 16;

export function parseText(raw: string): string {
  // Spaces are characters here, so only the quotes a paste brings along are
  // stripped: trimming the ends would change the answer with no message.
  const text = raw.replace(/^["']|["']$/g, "");
  if (text.length === 0) throw new Error("Type a string to walk.");
  if (text.length > MAX_LENGTH) {
    throw new Error(
      "That is " +
        String(text.length) +
        " characters; the picture holds " +
        String(MAX_LENGTH) +
        ".",
    );
  }
  return text;
}

/** A short string over a small alphabet, so repeats are likely. */
export function randomValues(random: () => number): Record<string, string> {
  const letters = "abc";
  const length = 5 + Math.floor(random() * 5);
  let text = "";
  for (let i = 0; i < length; i += 1) {
    text += letters[Math.floor(random() * letters.length)];
  }
  return { s: text };
}
