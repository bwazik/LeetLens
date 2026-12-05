/**
 * violation.ts - one failure, written the way a repair reads it.
 *
 * A repair line has four facts the model cannot get from the check's name: where in
 * its own draft the failure sits, what it put there, what the rule allows instead,
 * and the one sentence that says the fix. The shape is the same for every rule:
 *
 *   A2/overlay-undeclared at watch[0].overlays (nums) in approach two-pointers:
 *   found 'mid'. Allowed declared names: height, left, right.
 *   An overlay's var is the index variable the code declares.
 *
 * The check and rule ids come from the check itself, never from the message text,
 * so the same failure worded differently is the same line. A rule that fills none of
 * the parts still reads: the message carries the rest.
 */

export interface Violation {
  check: string;
  rule: string;
  /** "reference", or "approach <id>". */
  where: string;
  message: string;
  path?: string;
  subject?: string;
  found?: string;
  /** The allowed set, as a clause: "on an array: pointer, range, visited". */
  allowed?: string;
  fix?: string;
}

/** The longest a repair line runs before it is cut: the digest is a prompt, not a report. */
export const MAX_LINE = 320;

export function formatViolation(v: Violation): string {
  const parts: string[] = [
    v.check +
      "/" +
      v.rule +
      " at " +
      (v.path ?? v.where) +
      (v.subject ? " (" + v.subject + ")" : "") +
      " in " +
      v.where +
      ":",
  ];
  if (v.found) parts.push("found '" + v.found + "'.");
  if (v.allowed) parts.push("Allowed " + v.allowed + ".");
  if (v.fix) parts.push(v.fix);
  const line = parts.length > 1 ? parts.join(" ") : parts[0] + " " + v.message;
  return line.length > MAX_LINE ? line.slice(0, MAX_LINE - 3) + "..." : line;
}
