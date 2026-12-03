/**
 * 851, the one approach: ask everyone richer, remember the answer.
 *
 * The beat is one call: a person asks the people above them and keeps the quietest
 * name that comes back. A person already answered is a beat with no frame at all -
 * the memo hands the answer straight back - which is what makes the graph cost one
 * visit each instead of a walk per person.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function loudAndRich(richer, quiet) {
  const n = quiet.length;
  const richerThan = Array.from({ length: n }, () => []);
  for (const [a, b] of richer) richerThan[b].push(a);
  const answer = new Array(n).fill(-1);
  let calls = 0;
  // @step open
  function dfs(person) {
    calls = calls + 1;
    if (answer[person] !== -1) {
      // @step hit
      return answer[person];
    }
    // @step enter
    let best = person;
    for (const next of richerThan[person]) {
      const candidate = dfs(next);
      if (quiet[candidate] < quiet[best]) best = candidate;
    }
    answer[person] = best;
    // @step return
    return best;
  }
  for (let i = 0; i < n; i++) dfs(i);
  // @step done
  return answer;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "loudAndRich";

/** The person in hand at this beat; -1 outside the recursion. */
const PERSON = "typeof person === 'undefined' ? -1 : person";

/** The call in play at this beat: the running count, and the person in hand. */
const CALL = "calls, " + PERSON;

export const WATCH: WatchEntry[] = [
  // The code's own names, so the debug table reads beside the source.
  { name: "answer", expr: "answer.slice()" },
  { name: "calls", expr: "calls" },
  { name: "person", expr: "typeof person === 'undefined' ? 'none' : person" },
  { name: "labels", expr: "labels" },
  { name: "columns", expr: "columns" },
  { name: "edges", expr: "edges" },
  { name: "statuses", expr: "statusAt(" + CALL + ", beat)" },
  { name: "frames", expr: "framesAt(" + CALL + ", beat)" },
  { name: "returnsTo", expr: "callerOf(" + CALL + ", beat)" },
  { name: "needs", expr: "needsOf(" + CALL + ", beat)" },
  { name: "at", expr: "labelAt(" + CALL + ", beat)" },
  { name: "value", expr: "valueAt(" + CALL + ", beat)" },
  { name: "answers", expr: "answersAt(" + CALL + ", beat)" },
  { name: "people", expr: "people" },
  { name: "pairs", expr: "pairs" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  open: "{people} people and {pairs} richer pairs. Each person asks everyone richer than them and keeps the quietest name that comes back; the stack starts empty.",
  enter:
    "{at} goes on the stack: that person wants the quietest name among everyone richer than them. When the frame comes off it goes back to {returnsTo}, and {needs}.",
  hit: "{at} is already answered, so no frame goes on: the memo hands {value} straight into {returnsTo}, and {needs}.",
  return: "{at} comes off the stack with {value} and lands in {returnsTo}; {needs}.",
  done: "Every person has an answer: {answers}.",
};
