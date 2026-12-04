/**
 * 994, the one approach: rot one layer per minute.
 *
 * The beat is a minute, not a cell, because that is the rule the problem states:
 * every fresh orange next to a rotten one rots at the same time. The queue holds
 * the cells that will spread next minute, and its length is frozen before the
 * inner loop so this minute's new rot does not spread until the next one.
 */
import type { WatchEntry } from "../../lib/trace";

export const SOURCE = `function orangesRotting(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  let fresh = 0;
  const queue = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) fresh += 1;
      if (grid[r][c] === 2) queue.push([r, c]);
    }
  }
  let minutes = 0;
  // @step start
  while (fresh > 0 && queue.length > 0) {
    const spreading = queue.length;
    let rotted = 0;
    for (let k = 0; k < spreading; k++) {
      const [r, c] = queue.shift();
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
        if (grid[nr][nc] !== 1) continue;
        grid[nr][nc] = 2;
        fresh -= 1;
        rotted += 1;
        queue.push([nr, nc]);
      }
    }
    // A minute only counts when it actually rotted something: the last pass
    // through the queue can find nothing fresh, and that is not a minute.
    if (rotted === 0) break;
    minutes += 1;
    // @step minute if fresh > 0 && queue.length > 0
    // @step done if fresh === 0 || queue.length === 0
  }
  return fresh === 0 ? minutes : -1;
}`;

/** Function declared in SOURCE. */
export const ENTRY = "orangesRotting";

/**
 * One state per cell, read off the grid itself: empty, still fresh, rotten and
 * waiting to spread this next minute (in the queue), or rotten and done.
 */
const STATES = `(() => {
  const waiting = new Set(queue.map((cell) => cell[0] * cols + cell[1]));
  return grid.flat().map((value, index) => {
    if (value === 0) return 'water';
    if (value === 1) return 'land';
    return waiting.has(index) ? 'current' : 'flooded';
  });
})()`;

export const WATCH: WatchEntry[] = [
  { name: "values", expr: "grid.flat()" },
  { name: "cols", expr: "cols" },
  { name: "states", expr: STATES },
  { name: "queueItems", expr: "queue.map((cell) => '(' + cell[0] + ',' + cell[1] + ')')" },
  { name: "queueIds", expr: "queue.map((cell) => cell[0] + ':' + cell[1])" },
  { name: "front", expr: "queue.length" },
  { name: "fresh", expr: "fresh" },
  { name: "minutes", expr: "typeof minutes === 'undefined' ? 0 : minutes" },
  { name: "cells", expr: "rows * cols" },
];

/** One sentence per beat; `{name}` is filled from the captured values. */
export const NOTES: Record<string, string> = {
  start:
    "{fresh|fresh orange} and {front|rotten one} spreading, over {cells|cell}. Each beat is one minute, and the queue holds what spreads next minute.",
  minute:
    "Minute {minutes}: every fresh neighbour of a rotten orange rotted at once, leaving {fresh} fresh. The queue now holds {front} for the next beat.",
  done: "{fresh} fresh left after {minutes|minute}. With none left the answer is the minute count; with any left they were never reachable, so it is -1.",
};
