/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int OrangesRotting(int[][] grid) { // @js:1",
  "    var rows = grid.Length; // @js:2",
  "    var cols = grid[0].Length; // @js:3",
  "    var fresh = 0; // @js:4",
  "    var queue = new Queue<(int, int)>(); // @js:5",
  "    for (var r = 0; r < rows; r++) { // @js:6",
  "        for (var c = 0; c < cols; c++) { // @js:7",
  "            if (grid[r][c] == 1) fresh += 1; // @js:8",
  "            if (grid[r][c] == 2) queue.Enqueue((r, c)); // @js:9",
  "        } // @js:10",
  "    } // @js:11",
  "    var minutes = 0; // @js:12",
  "    while (fresh > 0 && queue.Count > 0) { // @js:13",
  "        minutes += 1; // @js:14",
  "        var spreading = queue.Count; // @js:15",
  "        for (var k = 0; k < spreading; k++) { // @js:16",
  "            var (r, c) = queue.Dequeue(); // @js:17",
  "            foreach (var (dr, dc) in new[] { (1, 0), (-1, 0), (0, 1), (0, -1) }) { // @js:18",
  "                var nr = r + dr; // @js:19",
  "                var nc = c + dc; // @js:20",
  "                if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue; // @js:21",
  "                if (grid[nr][nc] != 1) continue; // @js:22",
  "                grid[nr][nc] = 2; // @js:23",
  "                fresh -= 1; // @js:24",
  "                queue.Enqueue((nr, nc)); // @js:25",
  "            } // @js:26",
  "        } // @js:27",
  "    } // @js:28",
  "    return fresh == 0 ? minutes : -1; // @js:29",
  "} // @js:30",
];
