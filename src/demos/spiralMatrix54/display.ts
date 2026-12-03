/**
 * The C# the panel shows: the same simulation, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static List<int> SpiralOrder(int[][] matrix) { // @js:1",
  "    var rows = matrix.Length; // @js:2",
  "    var cols = matrix[0].Length; // @js:3",
  "    var seen = new bool[rows, cols]; // @js:4",
  "    var out = new List<int>(); // @js:5",
  "    var r = 0; // @js:6",
  "    var c = 0; // @js:7",
  "    var dr = 0; // @js:8",
  "    var dc = 1; // @js:9",
  "    for (var k = 0; k < rows * cols; k++) { // @js:10",
  "        out.Add(matrix[r][c]); // @js:11",
  "        seen[r, c] = true; // @js:12",
  "        var nr = r + dr; // @js:13",
  "        var nc = c + dc; // @js:14",
  "        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || seen[nr, nc]) { // @js:15",
  "            var turn = dr; // @js:16",
  "            dr = dc; // @js:17",
  "            dc = -turn; // @js:18",
  "        } // @js:19",
  "        r = r + dr; // @js:20",
  "        c = c + dc; // @js:21",
  "    } // @js:22",
  "    return out; // @js:23",
  "} // @js:24",
];
