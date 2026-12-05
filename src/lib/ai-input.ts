/**
 * What the apply route lets through to the background job.
 *
 * The job receives these values as workflow inputs and passes them to the
 * generator, so they are checked against a short allow-list first. A title
 * can hold letters, digits, spaces and the punctuation real LeetCode titles
 * use ("Pow(x, n)", "Two Sum II - Input Array Is Sorted"). It cannot hold
 * `$`, a backtick, a quote, a backslash, `;`, `|`, `&&`, angle brackets or a
 * line break.
 */
const TITLE = /^[A-Za-z0-9][A-Za-z0-9 ,.'()\-:&/+]{0,99}$/;
const PICK_ID = /^[A-Za-z0-9_-]{1,60}$/;
const MAX_PICKS = 20;

export function validTitle(title: unknown): title is string {
  return typeof title === "string" && TITLE.test(title) && !title.includes("&&");
}

export function validNumber(number: unknown): number is number {
  return typeof number === "number" && Number.isInteger(number) && number > 0 && number < 100000;
}

export function validPick(pick: unknown): pick is string[] {
  return (
    Array.isArray(pick) &&
    pick.length > 0 &&
    pick.length <= MAX_PICKS &&
    pick.every((id) => typeof id === "string" && PICK_ID.test(id))
  );
}

/** The first problem with the values, in words for the panel, or null when all are fine. */
export function inputProblem(input: {
  number: unknown;
  title: unknown;
  pick: unknown;
  pattern: unknown;
  patterns: readonly string[];
}): string | null {
  if (!validNumber(input.number)) return "The problem number must be a whole number above zero.";
  if (!validTitle(input.title))
    return "The title can only hold letters, digits, spaces and . , ' ( ) - : & / +, up to 100 characters.";
  if (!validPick(input.pick))
    return "The approaches to build must be ids made of letters, digits, - and _.";
  if (typeof input.pattern !== "string" || !input.patterns.includes(input.pattern))
    return "The pattern is not one the registry knows.";
  return null;
}
