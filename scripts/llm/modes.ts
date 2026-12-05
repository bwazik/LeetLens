/**
 * How many tokens each kind of call may spend. A call asks for one file or one
 * proposal, so the caps are small: a runaway reply stops early, and one request
 * stays under the per-minute token limit of the smaller tiers.
 *
 * propose: the JSON proposal of approaches.
 * draft:   the first write of a file.
 * repair:  a file written again after a gate or a check named it. It rewrites the
 *          whole file, so it gets the same cap as a draft.
 */
export const MODE_TOKENS = { propose: 2000, draft: 3000, repair: 3000 } as const;

export type Mode = keyof typeof MODE_TOKENS;

/** A file that an earlier try already produced is a repair; any other file is a draft. */
export function writeMode(hasPreviousVersion: boolean): Mode {
  return hasPreviousVersion ? "repair" : "draft";
}
