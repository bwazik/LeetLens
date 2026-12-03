/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int[][] RotateMatrix(int[][] matrix) { // @js:1",
  "    var n = matrix.Length; // @js:2",
  "    var rings = 0; // @js:3",
  "    for (var i = 0; i < n / 2; i++) { // @js:4",
  "        var last = n - 1 - i; // @js:5",
  "        for (var j = i; j < last; j++) { // @js:6",
  "            var far = n - 1 - j; // @js:7",
  "            var temp = matrix[i][j]; // @js:8",
  "            matrix[i][j] = matrix[far][i]; // @js:9",
  "            matrix[far][i] = matrix[n - 1 - i][far]; // @js:10",
  "            matrix[n - 1 - i][far] = matrix[j][n - 1 - i]; // @js:11",
  "            matrix[j][n - 1 - i] = temp; // @js:12",
  "        } // @js:13",
  "        rings = rings + 1; // @js:14",
  "    } // @js:15",
  "    return matrix; // @js:16",
  "} // @js:17",
];
