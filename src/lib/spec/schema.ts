/**
 * schema.ts - the one definition of a valid spec.
 *
 * A WalkSpec is what the model writes for one approach: the code with its
 * `// @step` markers, the variables worth drawing, and an optional one-line
 * reason per beat. Everything else (layout, views, notes, input, bounds) is
 * derived by code from this and from the problem's facts, so none of it is here.
 *
 * Enum errors list the allowed values, so a repair prompt can quote them.
 * Beats are not a field: they are the marker lines in `code` (see analyze.ts).
 * `beats` is only the ceiling of the band.
 */
import { z } from "zod";
import { PATTERNS } from "../../demos/patterns";

export const ROLES = ["pointer", "current", "visited", "frontier", "range", "path"] as const;
export type Role = (typeof ROLES)[number];

/** The kinds a `watch` entry may force with `as`. v1 is the flat ones only. */
export const AS_KINDS = ["array", "stack", "queue", "map", "set"] as const;
export type AsKind = (typeof AS_KINDS)[number];

/** Named tone rules. The set grows one rule at a time, each with a unit test. */
export const TONE_RULES = ["char-class", "zero-out"] as const;
export type ToneRule = (typeof TONE_RULES)[number];

export const COMPARE_MODES = ["exact", "unordered", "unordered-nested", "float"] as const;
export type CompareMode = (typeof COMPARE_MODES)[number];

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const ident = z.string().regex(IDENT, "must be a variable name");

export const OverlaySchema = z.strictObject({
  role: z.enum(ROLES),
  /** The variable that holds the index (pointer, current), the two indexes "lo,hi" (range), or the flags (visited). */
  var: z.string().min(1).max(40),
  label: z.string().min(1).max(30).optional(),
  /** Draw an out-of-range index on the nearest cell. Default off: out of range is hidden. */
  clamp: z.boolean().optional(),
});
export type Overlay = z.infer<typeof OverlaySchema>;

export const WatchObjectSchema = z.strictObject({
  name: z.string().min(1).max(40),
  as: z.enum(AS_KINDS).optional(),
  overlays: z.array(OverlaySchema).max(6).optional(),
  /** A computed value such as `stack.length`; `name` is then only a label. */
  expr: z.string().min(1).max(200).optional(),
  tones: z.enum(TONE_RULES).optional(),
  /** The title over the view. Default: the name, split into words ("maxArea" is "Max area"). */
  label: z.string().min(1).max(40).optional(),
  /** Draw a scalar large: the one value the walk is working out. Off unless the spec says so. */
  emphasis: z.boolean().optional(),
  /** The small note beside the title: what the values are ("int", "numbers", "day numbers"). Not on an array. */
  hint: z.string().min(1).max(30).optional(),
  /** `false`: record the value at every beat but draw nothing, so a note's `detail` can cite it. Needs `expr`. */
  draw: z.boolean().optional(),
});
export type WatchObject = z.infer<typeof WatchObjectSchema>;

export type Watch = string | WatchObject;

/**
 * A variable name, or an object. Not a plain union, because a union reports
 * "Invalid input" and hides which enum value was wrong.
 */
export const WatchSchema = z.any().superRefine((value, ctx) => {
  const parsed =
    typeof value === "string" ? ident.safeParse(value) : WatchObjectSchema.safeParse(value);
  if (parsed.success) return;
  for (const issue of parsed.error.issues)
    ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
}) as unknown as z.ZodType<Watch>;

/** The reason shown after what changed. A number in a sentence is how a note goes stale. */
export const BeatNoteSchema = z.strictObject({
  why: z
    .string()
    .min(1)
    .max(140, "why is at most 140 characters")
    .refine((s) => !/\d/.test(s), "why must not contain digits: the numbers come from the run")
    .refine((s) => !/[{}]/.test(s), "why must not contain braces")
    .optional(),
  /**
   * A sentence over tracked values, `{name}` for each, filled from the run. Digits are not
   * allowed outside a placeholder: a number typed here would go stale. Each name must be a
   * watch entry (drawn or not); analysis checks it.
   */
  detail: z
    .string()
    .min(1)
    .max(200, "detail is at most 200 characters")
    .refine(
      (s) => !/\d/.test(s.replace(/\{[A-Za-z_$][A-Za-z0-9_$]*\}/g, "")),
      "detail must not contain digits outside a {name} placeholder: the numbers come from the run",
    )
    .refine(
      (s) => !/[{}]/.test(s.replace(/\{[A-Za-z_$][A-Za-z0-9_$]*\}/g, "")),
      "detail braces must be a {name} placeholder",
    )
    .optional(),
});
export type BeatNote = z.infer<typeof BeatNoteSchema>;

export const WalkSpecSchema = z.strictObject({
  schema: z.literal(1),
  id: z.string().regex(KEBAB, "must be kebab-case").min(1).max(40),
  label: z.string().min(3).max(60),
  summary: z.string().min(10).max(300),
  complexity: z.strictObject({ time: z.string().min(1).max(40), space: z.string().min(1).max(40) }),
  /** Ceiling of the beat band; the default is 16. The floor is 3, set by the checks, not here. */
  beats: z.number().int().min(3).max(40).optional(),
  code: z.array(z.string()).min(1).max(120),
  watch: z.array(WatchSchema).min(1).max(12),
  notes: z.record(z.string().regex(/^[A-Za-z0-9_-]+$/), BeatNoteSchema).optional(),
});
export type WalkSpec = z.infer<typeof WalkSpecSchema>;

const PATTERN_NAMES = PATTERNS.map((p) => p.name);

export const ProblemSpecSchema = z.strictObject({
  schema: z.literal(1),
  number: z.number().int().positive(),
  pattern: z
    .string()
    .refine(
      (p) => PATTERN_NAMES.includes(p),
      "pattern must be one of: " + PATTERN_NAMES.join(", "),
    ),
  compare: z.enum(COMPARE_MODES),
  reference: z.array(z.string()).min(1).max(80),
  approaches: z.array(WalkSpecSchema).min(1).max(3),
  generated: z.record(z.string(), z.unknown()).optional(),
});
export type ProblemSpec = z.infer<typeof ProblemSpecSchema>;

/** The model's whole reply: one JSON document, one call. */
/**
 * One example's walk, in the model's own words: the intermediate states from the input
 * to the answer. The last entry must equal the example's expected output, which code
 * checks at no call cost (static.ts, A2 trace-last). It is the model's chance to catch
 * a misreading before any code is written: #3561 answered a different problem, and a
 * trace of its own examples would have shown it.
 */
export const TraceSchema = z.strictObject({
  /** 1-based, the example's position in the facts. */
  example: z.number().int().min(1).max(20),
  states: z.array(z.string().min(1).max(200)).min(2).max(40),
});
export type Trace = z.infer<typeof TraceSchema>;

export const DraftBundleSchema = ProblemSpecSchema.pick({
  pattern: true,
  compare: true,
  reference: true,
  approaches: true,
})
  .extend({
    /** The problem's rule in one sentence, every special case included. */
    rule: z.string().min(10).max(400),
    /** One trace per example, in example order. */
    traces: z.array(TraceSchema).min(1).max(5),
  })
  .superRefine((bundle, ctx) => {
    const seen = new Set<string>();
    bundle.approaches.forEach((a, i) => {
      if (seen.has(a.id))
        ctx.addIssue({
          code: "custom",
          path: ["approaches", i, "id"],
          message: "approach ids must be unique inside the problem",
        });
      seen.add(a.id);
      a.watch.forEach((entry, j) => {
        if (typeof entry === "string") return;
        if (entry.expr !== undefined)
          ctx.addIssue({
            code: "custom",
            path: ["approaches", i, "watch", j, "expr"],
            message:
              "expr is not written in a new draft: the run supplies the value, so watch the variable the code computes",
          });
        if (entry.draw !== undefined)
          ctx.addIssue({
            code: "custom",
            path: ["approaches", i, "watch", j, "draw"],
            message:
              "draw is not written in a new draft: code decides what is drawn, so watch the value as a plain name",
          });
      });
      // One lint for every string the model writes, so the same trap cannot come back
      // under another name: numbers come off the run, braces are templates, an empty
      // quote or bracket is a value that never arrived, and a reason is one clause.
      const authored = (text: string, path: (string | number)[], what: string, max: number) => {
        if (/\d/.test(text))
          ctx.addIssue({
            code: "custom",
            path,
            message:
              what + " carries a digit: numbers are read off the run, so write it without one",
          });
        if (/[{}]/.test(text))
          ctx.addIssue({
            code: "custom",
            path,
            message: what + " carries a brace: a template placeholder where plain words belong",
          });
        if (/''|""|\(\)|\[\]/.test(text))
          ctx.addIssue({
            code: "custom",
            path,
            message: what + " carries an empty quote or bracket: a value that never arrived",
          });
        if (text.length > max)
          ctx.addIssue({
            code: "custom",
            path,
            message:
              what + " is " + String(text.length) + " characters; the most is " + String(max),
          });
      };
      authored(a.label, ["approaches", i, "label"], "the approach label", 60);
      authored(a.summary, ["approaches", i, "summary"], "the approach summary", 300);
      const whys = new Map<string, string>();
      Object.entries(a.notes ?? {}).forEach(([key, note]) => {
        if (note.why === undefined) return;
        authored(
          note.why,
          ["approaches", i, "notes", key, "why"],
          "the reason for `" + key + "`",
          120,
        );
        const twin = whys.get(note.why);
        if (twin !== undefined)
          ctx.addIssue({
            code: "custom",
            path: ["approaches", i, "notes", key, "why"],
            message:
              "the reason for `" +
              key +
              "` is the same as the reason for `" +
              twin +
              "`: each beat says why it happened, so two beats with one reason say nothing about either",
          });
        else whys.set(note.why, key);
      });
      Object.entries(a.notes ?? {}).forEach(([key, note]) => {
        if (note.detail !== undefined)
          ctx.addIssue({
            code: "custom",
            path: ["approaches", i, "notes", key, "detail"],
            message:
              "detail is not written in a new draft: code fills the numbers from the run, so a note carries only why",
          });
      });
    });
  });
export type DraftBundle = z.infer<typeof DraftBundleSchema>;

/**
 * `detail`, `draw` and `expr` are still in the shapes above, because a legacy spec keeps
 * them (see WalkSpecSchema): converting an existing problem must read what it wrote. A new
 * draft may not write them - the run supplies the numbers, and code decides what is drawn -
 * so DraftBundleSchema rejects them as an A1 failure, naming the path.
 */

/**
 * A draft as the spec the repo holds. `rule` and `traces` are the model's reasoning
 * about the problem, checked before any code runs; they are not page content, so they
 * do not go into spec.json.
 */
export function specFromDraft(bundle: DraftBundle): Omit<DraftBundle, "rule" | "traces"> {
  const spec: Partial<DraftBundle> = { ...bundle };
  delete spec.rule;
  delete spec.traces;
  return spec as Omit<DraftBundle, "rule" | "traces">;
}

/** Facts as facts.json holds them (see scripts/leetcode/facts.ts). The statement stays a link. */
export const FactsSchema = z.object({
  number: z.number().int().positive(),
  slug: z.string().min(1),
  title: z.string().min(1),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  url: z.string().url(),
  signature: z.object({
    name: ident,
    params: z.array(z.object({ name: ident, type: z.string().min(1) })),
    returns: z.string().min(1),
  }),
  constraints: z.array(z.string()),
  examples: z.array(z.object({ args: z.record(z.string(), z.unknown()), expected: z.unknown() })),
  source: z.enum(["leetcode-graphql", "manual"]),
  fetchedAt: z.string(),
});

/** One line per issue, with its path, for the model and for the owner. */
export function issuesOf(error: z.ZodError): string[] {
  return error.issues.map((i) => (i.path.length ? i.path.join(".") + ": " : "") + i.message);
}
