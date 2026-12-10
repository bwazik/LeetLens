/**
 * approach-rows.ts - the approach data a seed publishes beside the problem row.
 *
 * Traces live in the database, not the repo (docs/ai/roadmap.md): a demo is
 * authored in a scratch folder, gated there, and published by
 * `scripts/publish-problem.ts`, which writes per approach the runnable
 * source and the finished plans for the worked examples into the
 * `approaches`/`traces` tables the schema already had. The site draws only
 * stored plans and bundles; no demo code ships in the app bundle.
 *
 * The stored payload is a contract: `plan` JSONB on the traces row holds
 * `{views, layout, fields, cases: [{values, plan}]}` (phase 1) plus the
 * phase-2 bundle `{entry, watch, notes, bundleText, isDefault}` — a
 * self-contained CJS bundle of the demo module, which the trace endpoint
 * evaluates server-side to rebuild plans for visitor-typed inputs with the
 * demo's exact parsers, context and format (no generic re-implementation).
 * `src/lib/problems/queries.ts` reads exactly that shape back.
 */
import { createHash } from "node:crypto";
import path from "node:path";
import { buildSync } from "esbuild";
import { initialValues, type DemoSpec } from "../../src/lib/demo";
import type { Plan } from "../../src/lib/plan";
import type { WatchEntry } from "../../src/lib/trace";

/** The LeetCode slug in a demo's provenance link, or null when it has none. */
export function slugFromUrl(url: string | undefined): string | null {
  const match = url ? /leetcode\.com\/problems\/([^/]+)\//.exec(url) : null;
  return match?.[1] ?? null;
}

export interface StoredCase {
  /** The exact field values this plan was built from (defaults merged with the example). */
  values: Record<string, string>;
  plan: Plan;
}

export interface StoredApproachPlans {
  views: Plan["views"];
  layout: Plan["layout"];
  fields: DemoSpec["fields"];
  cases: StoredCase[];
  /** Phase 2: the run spec and the bundled demo module the trace endpoint executes. */
  entry: string;
  watch: WatchEntry[];
  notes: Record<string, string>;
  bundleText: string;
  isDefault: boolean;
}

export interface ApproachSeedRow {
  number: number;
  slug: string;
  approachSlug: string;
  name: string;
  idea: string;
  source: string;
  position: number;
  sourceHash: string;
  beatCount: number;
  byteSize: number;
  plan: StoredApproachPlans;
}

function numberOf(demo: DemoSpec): number {
  const [raw] = demo.label.split("·").map((part) => part.trim());
  return Number(raw);
}

const bundleCache = new Map<string, string>();

/** Bundle one demo folder to a self-contained CJS text (cached per folder). */
function bundleForFolder(folderAbs: string): string {
  const cached = bundleCache.get(folderAbs);
  if (cached !== undefined) return cached;
  const rel = path
    .relative(process.cwd(), path.join(folderAbs, "index.ts"))
    .split(path.sep)
    .join("/");
  const specifier = rel.startsWith("./") || rel.startsWith("../") ? rel : "./" + rel;
  const result = buildSync({
    stdin: {
      contents: `import { demo } from "${specifier}";\nexport { demo };\n`,
      resolveDir: process.cwd(),
      sourcefile: "seed-entry.ts",
      loader: "ts",
    },
    bundle: true,
    platform: "node",
    format: "cjs",
    // zod stays external (the endpoint supplies it): bundling it into every
    // problem's payload would publish the same ~700KB 42 times.
    external: ["zod"],
    target: "es2022",
    write: false,
    logLevel: "silent",
  });
  const text = result.outputFiles[0]?.text ?? "";
  if (text === "") throw new Error("bundling " + folderAbs + " produced nothing");
  bundleCache.set(folderAbs, text);
  return text;
}

/** Approach rows for one demo living at `folderAbs` (registry or scratch). */
export function approachRowsForDemo(demo: DemoSpec, folderAbs: string): ApproachSeedRow[] {
  const rows: ApproachSeedRow[] = [];
  {
    const n = numberOf(demo);
    if (!Number.isFinite(n)) return rows;
    const slug = slugFromUrl(demo.provenance.statement.url) ?? demo.id;
    const defaults = initialValues(demo);

    demo.approaches.forEach((approach, position) => {
      const cases: StoredCase[] = demo.examples.map((example) => {
        const values = { ...defaults, ...example.input };
        return { values, plan: approach.build(values) };
      });
      const payload: StoredApproachPlans = {
        views: cases[0]?.plan.views ?? [],
        layout: cases[0]?.plan.layout,
        fields: demo.fields,
        cases,
        entry: approach.run.entry,
        watch: approach.run.watch,
        notes: approach.run.notes,
        // One copy per demo, on its default approach row; the endpoint loads
        // the first non-empty bundleText it finds for the problem.
        bundleText: approach.id === demo.defaultApproach ? bundleForFolder(folderAbs) : "",
        isDefault: approach.id === demo.defaultApproach,
      };
      const hash = createHash("sha256");
      hash.update(approach.run.source);
      hash.update(JSON.stringify({ watch: approach.run.watch, notes: approach.run.notes }));
      hash.update(JSON.stringify({ views: payload.views, layout: payload.layout }));
      hash.update(payload.bundleText);
      rows.push({
        number: n,
        slug,
        approachSlug: approach.id,
        name: approach.label,
        idea: approach.summary,
        source: approach.run.source,
        position,
        sourceHash: hash.digest("hex"),
        beatCount: cases[0]?.plan.steps.length ?? 0,
        byteSize: Buffer.byteLength(JSON.stringify(payload)),
        plan: payload,
      });
    });
  }
  return rows;
}


