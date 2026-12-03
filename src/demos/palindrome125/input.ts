/** Typed input for 125: the string itself, quotes and all. */
export const INPUT_TEXT = "never odd or even";

/** Caps that keep the walk short enough to watch. */
export const MAX_LEN = 20;

export function parseText(raw: string): string {
  const text = raw.trim().replace(/^["']|["']$/g, "");
  if (text.length === 0) throw new Error("Type a string, like never odd or even.");
  if (text.length > MAX_LEN) {
    throw new Error(
      "That is " + String(text.length) + " characters; the picture holds " + String(MAX_LEN) + ".",
    );
  }
  const letters = text.split("").filter((ch) => /[a-z0-9]/i.test(ch));
  if (letters.length < 2)
    throw new Error("At least two letters or digits, or there is nothing to compare.");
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
