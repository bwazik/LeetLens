/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int NumIslands(char[][] grid) { // @js:1",
  "    var rows = grid.Length; // @js:2",
  "    var cols = grid[0].Length; // @js:3",
  "    var seen = new bool[rows, cols]; // @js:4",
  "    var stack = new Stack<(int, int)>(); // @js:6",
  "    var islands = 0; // @js:7",
  "    for (var r = 0; r < rows; r++) { // @js:8",
  "        for (var c = 0; c < cols; c++) { // @js:9",
  "            if (grid[r][c] == '1' && !seen[r, c]) { // @js:10",
  "                islands++; // @js:11",
  "                stack.Push((r, c)); // @js:12",
  "                seen[r, c] = true; // @js:13",
  "                while (stack.Count > 0) { // @js:14",
  "                    var (row, col) = stack.Pop(); // @js:15",
  "                    foreach (var (dr, dc) in Steps) { // @js:16",
  "                        var nr = row + dr; // @js:17",
  "                        var nc = col + dc; // @js:18",
  "                        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue; // @js:19",
  "                        if (grid[nr][nc] != '1' || seen[nr, nc]) continue; // @js:20",
  "                        seen[nr, nc] = true; // @js:21",
  "                        stack.Push((nr, nc)); // @js:22",
  "                    } // @js:23",
  "                } // @js:24",
  "            } // @js:25",
  "        } // @js:26",
  "    } // @js:27",
  "    return islands; // @js:28",
  "} // @js:29",
];
