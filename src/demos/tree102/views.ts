/** What 102 draws, and where: the tree is the canvas, the queue and the level sit below. */
import type { PlanLayout, ViewSpec } from "../../lib/plan";

export const VIEWS: ViewSpec[] = [
  {
    kind: "tree",
    id: "tree",
    label: "root",
    hint: "tree",
    source: "values",
    leftSource: "left",
    rightSource: "right",
    statusSource: "status",
    rootSource: "root",
  },
  {
    kind: "queue",
    id: "queue",
    label: "queue",
    hint: "front to back",
    source: "queue",
    idsSource: "queueIds",
  },
  { kind: "array", id: "level", label: "level", source: "level" },
];

export const LEGEND = [
  { label: "queued", tone: "bracket" },
  { label: "visited", tone: "letter" },
];

export const LAYOUT: PlanLayout = {
  canvas: "tree",
  panels: [
    { id: "queue", views: ["queue"] },
    { id: "level", views: ["level"] },
  ],
};
