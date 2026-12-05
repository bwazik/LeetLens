/**
 * provenance.ts - where a problem's words came from.
 *
 * The statement on LeetCode is not ours to publish, so a problem keeps a link to
 * it and, once somebody has actually fetched and read it, a hash of what they
 * read. The examples in the fields are our own inputs, or parsed from the statement (see `examples`). This record is what makes
 * those claims checkable rather than promised: it is data in the repo, and a
 * test holds every problem to having one and keeps a statement from being pasted
 * into it.
 */
export interface Provenance {
  /** Problem id, matching the registry. */
  id: string;
  /** Our own words for the title; the page's own title is not copied. */
  title: string;
  /**
   * The statement: a link, and a hash only once a person has fetched and read
   * it. `fetched: false` means nobody has, so there is nothing to hash.
   */
  statement:
    | { url: string; fetched: false }
    | { url: string; fetched: true; hash: string; reviewedBy: string; reviewedAt: string };
  /**
   * Where the worked examples came from: written here by hand, or parsed from the
   * statement's own examples by the facts step (a spec problem).
   */
  examples: "written here" | "parsed from LeetCode";
  /** One entry per approach in the spec, in the same order. */
  approaches: Array<{ id: string; source: "written here" | "drafted, reviewed by hand" }>;
  /** The date the gates last passed on this problem. */
  verified: string;
  /**
   * Present only when a model wrote the problem's files. Which model answered,
   * a hash of the final prompt, how many tries it took, and where the gates
   * stood. A person still reviews the picture; this is the audit trail.
   */
  generated?: {
    model: string;
    provider: string;
    /** sha256 of the prompt that produced the files that passed. */
    promptHash: string;
    attempts: number;
    /** One short line: each gate and whether it passed. */
    gates: string;
  };
}
