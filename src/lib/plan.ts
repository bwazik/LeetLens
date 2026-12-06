/**
 * plan.ts - the presentation contract.
 *
 * A plan is what the renderer consumes: code, steps measured by the tracer,
 * and a list of views saying which measured variable goes where. The renderer
 * knows nothing about any particular problem; the demo file owns every name
 * you see on screen.
 */
import type { Step, Trace } from "./trace";
import { PLAN_SCHEMA } from "./schema";

/**
 * What gives an item its identity on screen. "slot" is the position in the
 * collection, which suits a stack or a window walked by index. "value" is the
 * item's own text, which suits a set or a map key that moves.
 */
export type ViewIdentity = "slot" | "value";

export type ViewSpec =
  | {
      kind: "array";
      id: string;
      label: string;
      source: string;
      /** Zero or more pointers drawn above the cells, each with its own label. */
      pointers?: Array<{ name: string; indexSource: string }>;
      /** Optional parallel array of tone names, one per item. */
      tonesSource?: string;
      /** What a cell is: its position (default) or its value. */
      identity?: ViewIdentity;
    }
  | {
      kind: "tree";
      id: string;
      label: string;
      hint?: string;
      /** Flat arrays, one entry per node, in the plan's own index order. */
      source: string;
      leftSource: string;
      rightSource: string;
      /** One status per node: unvisited, queued, visited, current. */
      statusSource: string;
      /** Measured index of the root; -1 draws an empty tree. */
      rootSource: string;
    }
  | {
      kind: "graph";
      id: string;
      label: string;
      hint?: string;
      /** One label per node, in the plan's own index order. */
      source: string;
      /** Column (layer) per node: a node sits one column right of what it waits on. */
      columnSource: string;
      /** Remaining in-degree per node, drawn as a badge. -1 hides it. */
      degreeSource?: string;
      /** One state per node: unvisited, frontier, current, drained, blocked. */
      statesSource: string;
      /** The edges still in play, as "from>to" index pairs. A used-up edge is absent. */
      edgesSource: string;
    }
  | {
      kind: "grid";
      id: string;
      label: string;
      hint?: string;
      /** Every cell's value in row-major order: "1" land, "0" water. */
      source: string;
      /** How many columns; the rows follow from the number of cells. */
      columnsSource: string;
      /** One state per cell: water, land, flooded, current. */
      statesSource: string;
      /** Cells trading with each other this step, as "from>to" index pairs. One
       *  thin arc per pair, so a swap is a visible exchange rather than four
       *  values repainting at once. */
      pairsSource?: string;
    }
  | {
      kind: "groups";
      id: string;
      label: string;
      hint?: string;
      /** One label per node, in node order. */
      source: string;
      /** The root's label per node: nodes with the same root are one set. */
      rootSource: string;
      /** One state per node: member, current, cycle. */
      statesSource: string;
    }
  | {
      kind: "trie";
      id: string;
      label: string;
      hint?: string;
      /** One character per node; empty for the root. */
      source: string;
      /** Index of the parent per node, -1 for the root. */
      parentSource: string;
      /** "1" when a word ends at that node. */
      endsSource: string;
      /** One state per node: unvisited, path, current. */
      statesSource: string;
    }
  | {
      kind: "queue";
      id: string;
      label: string;
      source: string;
      /** Optional parallel array of stable ids, so a dequeue leaves at the front. */
      idsSource?: string;
      hint?: string;
      /** What an item is: its position (default) or its value. */
      identity?: ViewIdentity;
    }
  | { kind: "stack"; id: string; label: string; source: string; hint?: string }
  | {
      kind: "heap";
      id: string;
      label: string;
      source: string;
      /** How many cells are in the heap. */
      sizeSource: string;
      /** Optional per-cell state: "compare" lights the two cells a swap touched. */
      statesSource?: string;
      hint?: string;
    }
  | {
      kind: "linked";
      id: string;
      label: string;
      source: string;
      /** Per node, the index of the node it points at, or -1 for null. */
      nextSource: string;
      /** Named pointers, each an index source; -1 means the pointer is on null. */
      pointers?: Array<{ name: string; indexSource: string }>;
      /**
       * Which pointer carries the accent at a beat - the one that moved. Any
       * number of pointers may be declared; the rest are drawn muted. Defaults to
       * the last one.
       */
      actor?: string;
      hint?: string;
    }
  | {
      kind: "map";
      id: string;
      label: string;
      source: string;
      /** Optional parallel array of states, one per entry: "hit" lights the row. */
      statesSource?: string;
      /**
       * Declared, never inferred: an empty map is still a map, and its header
       * still names two columns. A set is the same table with one column.
       */
      shape?: "map" | "set";
      hint?: string;
    }
  | {
      kind: "scalar";
      id: string;
      label: string;
      source: string;
      hint?: string;
      emphasis?: boolean;
    };

/**
 * One panel below the canvas: an ordered list of view ids drawn side by side.
 *
 * Panels are a list, not a canvas-plus-rail pair, so a sixth view is a matter of
 * naming the panel it belongs in and where that panel sits - the renderer walks
 * the list in order and draws whatever it finds.
 */
export interface PlanPanel {
  /** Stable id, for keys and for a view that wants to say where it belongs. */
  id: string;
  /** View ids, drawn side by side in this order. At least one. */
  views: string[];
}

/**
 * Where each view goes: one primary canvas, and an ordered list of panels under
 * it. Anything not named is not drawn.
 */
export interface PlanLayout {
  /** The structure the code is walking over, drawn large at the top. */
  canvas: string;
  /** Panels below the canvas, in the order they are drawn. */
  panels?: PlanPanel[];
}

export interface Plan {
  /** Which version of this shape the renderer is being handed. */
  schema: number;
  id: string;
  title: string;
  input: string;
  result: string;
  /** Whether the header wraps input and result in quotes. Default true (text
   *  inputs); set false when they are already code, like an int array. */
  quote?: boolean;
  /** The code that actually ran; step.line indexes into this. */
  code: string[];
  /** Colour key shown next to the drawing. Tone names map to CSS classes. */
  legend?: Array<{ label: string; tone: string }>;
  /** Word before the legend entries. Default "tokens". */
  legendLabel?: string;
  /** Which view is the canvas, and which panels sit under it, in order. */
  layout?: PlanLayout;
  views: ViewSpec[];
  steps: Step[];
  /**
   * Pointer index names the run never recorded a value for. The compile maps a missing
   * index to -1 so the arrow hides instead of sitting on the first cell, which is right
   * for a pointer that has not been set yet and wrong for one that is never set at all:
   * this list is how the reach gate tells the two apart after that mapping.
   */
  hiddenPointers?: string[];
}

export function toPlan(
  trace: Trace,
  opts: {
    id: string;
    views: ViewSpec[];
    legend?: Plan["legend"];
    legendLabel?: string;
    layout?: PlanLayout;
    quote?: boolean;
  },
): Plan {
  return {
    schema: PLAN_SCHEMA,
    id: opts.id,
    title: trace.meta.title,
    input: trace.meta.input,
    result: trace.meta.result,
    quote: opts.quote,
    code: trace.code,
    legend: opts.legend,
    legendLabel: opts.legendLabel,
    layout: opts.layout,
    views: opts.views,
    steps: trace.steps,
  };
}

/**
 * A display line may end with `// @js:<n>` to say which executed line it
 * mirrors. The panel strips the marker and highlights the matching line, so
 * the shown source stays tied to the measured run without a parallel map.
 */
export function stripMarker(line: string): { text: string; jsLine: number | null } {
  const match = line.match(/\s*\/\/\s*@js:(\d+)\s*$/);
  if (!match) return { text: line, jsLine: null };
  return { text: line.slice(0, match.index).replace(/\s+$/, ""), jsLine: Number(match[1]) };
}

function sameValue(a: Step | undefined, b: Step, source: string): boolean {
  if (!a) return false;
  return JSON.stringify(a.vars[source]) === JSON.stringify(b.vars[source]);
}

/**
 * Sources whose measured value changed between two steps, in view order.
 * The player uses the position in this list to stagger the pulses, so a step
 * that touches three variables animates them in sequence, not all at once.
 */
export function changedSources(prev: Step | undefined, current: Step, views: ViewSpec[]): string[] {
  const changed: string[] = [];
  for (const view of views) {
    if (!sameValue(prev, current, view.source)) changed.push(view.source);
  }
  return changed;
}

/** Value of a step variable, or undefined when the step did not record it. */
export function varOf(step: Step, source: string) {
  return step.vars[source];
}

/**
 * The closed set of tone names an array view may draw. Each has a `.cell--<tone>`
 * rule in views.css; the empty string is the neutral cell. A name outside this
 * set draws nothing, so the plan-level check below rejects it.
 */
export const TONES = ["digit", "bracket", "letter", "hot", "out", "pair"] as const;
export type Tone = (typeof TONES)[number];

/** Every tone a plan draws that is neither empty nor in TONES, once each, with the first beat it appears at. */
export function toneProblems(plan: Pick<Plan, "views" | "steps">): string[] {
  const allowed: readonly string[] = TONES;
  const found = new Map<string, string>();
  for (const view of plan.views) {
    if (view.kind !== "array" || !view.tonesSource) continue;
    for (const step of plan.steps) {
      const value = step.vars[view.tonesSource];
      if (!value || value.t !== "arr") continue;
      for (const item of value.items) {
        if (item.t !== "str" || item.v === "" || allowed.includes(item.v)) continue;
        const key = view.id + ": " + JSON.stringify(item.v);
        if (!found.has(key)) found.set(key, "beat " + String(step.i));
      }
    }
  }
  return [...found].map(
    ([key, at]) =>
      "view " + key + " is not a tone (first at " + at + "); the tones are " + TONES.join(", "),
  );
}
