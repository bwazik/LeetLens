/** Typed input for 125: the string itself, quotes and all. */
export const INPUT_TEXT = "never odd or even";

/** The picture holds this many characters, which is enough for the page's own
 *  example (30 characters) with room to spare. */
export const MAX_LEN = 40;

export function parseText(raw: string): string {
  // An empty string and a single character are both legal input, and both are
  // palindromes, so neither is turned away.
  const text = raw.replace(/^\s*["']|["']\s*$/g, "");
  if (text.length > MAX_LEN) {
    throw new Error(
      "That is " + String(text.length) + " characters; the picture holds " + String(MAX_LEN) + ".",
    );
  }
  return text;
}

/** A random short string, half of them palindromes, with spaces in the mix. */
export function randomValues(random: () => number): Record<string, string> {
  const alphabet = "abcde";
  const length = 4 + Math.floor(random() * 9);
  const make = (): string => {
    let text = "";
    for (let i = 0; i < length; i += 1) text += alphabet[Math.floor(random() * alphabet.length)];
    return text;
  };
  let text = make();
  if (random() < 0.5) text = text + text.split("").reverse().join("");
  if (random() < 0.4) {
    const at = 1 + Math.floor(random() * (text.length - 1));
    text = text.slice(0, at) + " " + text.slice(at);
  }
  return { text: text.slice(0, MAX_LEN) };
}
