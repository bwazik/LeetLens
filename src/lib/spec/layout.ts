/**
 * layout.ts - the watch list in, a canvas and panels out.
 *
 * The canvas is the structure the code walks over, drawn large; panels sit under
 * it. Which structure wins is a fixed priority (grid, tree, graph, linked, array,
 * then the rest), ties by watch order. Scalars gather in one panel. Over the
 * limit, the lowest priority views are dropped and reported by name, so the model
 * is told which to merge instead of the screen silently losing one.
 */
import type { PlanLayout, PlanPanel, ViewSpec } from "../plan";

export interface Limits {
  /** Panels under the canvas (the gates' own limit). */
  panels: number;
  /** Views side by side in one panel. */
  perPanel: number;
}

export const LIMITS: Limits = { panels: 2, perPanel: 3 };

const CANVAS_PRIORITY: ViewSpec["kind"][] = [
  "grid",
  "tree",
  "graph",
  "linked",
  "array",
  "map",
  "queue",
  "stack",
  "heap",
  "groups",
  "trie",
];

export type LayoutResult =
  | { ok: true; layout: PlanLayout }
  | { ok: false; layout: PlanLayout; dropped: string[]; errors: string[] };

export function pickCanvas(views: ViewSpec[]): ViewSpec | undefined {
  const structures = views.filter((v) => v.kind !== "scalar");
  for (const kind of CANVAS_PRIORITY) {
    const found = structures.find((v) => v.kind === kind);
    if (found) return found;
  }
  return views[0];
}

export function layout(views: ViewSpec[], limits: Limits = LIMITS): LayoutResult {
  const canvas = pickCanvas(views);
  if (!canvas) return { ok: true, layout: { canvas: "" } };
  const rest = views.filter((v) => v !== canvas);
  const structures = rest.filter((v) => v.kind !== "scalar").map((v) => v.id);
  const scalars = rest.filter((v) => v.kind === "scalar").map((v) => v.id);

  // One structure and its scalars read as one thing (the queue and the best so
  // far), so they share a panel instead of leaving the structure half a column.
  let groups: string[][] =
    structures.length === 1 && scalars.length > 0
      ? [[...structures, ...scalars]]
      : [...structures.map((id) => [id]), ...(scalars.length ? [scalars] : [])];
  // Too many panels: the structures share one, the scalars keep theirs.
  if (groups.length > limits.panels)
    groups = [...(structures.length ? [structures] : []), ...(scalars.length ? [scalars] : [])];

  const dropped: string[] = [];
  const panels: PlanPanel[] = groups
    .slice(0, limits.panels)
    .map((ids, i) => {
      dropped.push(...ids.slice(limits.perPanel));
      return { id: "panel-" + String(i + 1), views: ids.slice(0, limits.perPanel) };
    })
    .filter((p) => p.views.length > 0);
  for (const g of groups.slice(limits.panels)) dropped.push(...g);

  const result: PlanLayout = { canvas: canvas.id, ...(panels.length ? { panels } : {}) };
  if (dropped.length === 0) return { ok: true, layout: result };
  return {
    ok: false,
    layout: result,
    dropped,
    errors: [
      "too-many-views: " +
        dropped.join(", ") +
        " would not fit (the canvas plus " +
        String(limits.panels) +
        " panels of " +
        String(limits.perPanel) +
        "); watch fewer variables or merge them",
    ],
  };
}
