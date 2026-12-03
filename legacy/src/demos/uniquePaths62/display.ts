/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int UniquePaths(int m, int n) { // @js:1",
  "    var dp = new int[m][]; // @js:2",
  "    for (var r = 0; r < m; r++) { // @js:3",
  "        dp[r] = new int[n]; // @js:4",
  "        for (var c = 0; c < n; c++) { // @js:5",
  "            if (r == 0 || c == 0) { // @js:6",
  "                dp[r][c] = 1; // @js:7",
  "            } else { // @js:8",
  "                dp[r][c] = dp[r - 1][c] + dp[r][c - 1]; // @js:9",
  "            } // @js:10",
  "        } // @js:11",
  "    } // @js:12",
  "    return dp[m - 1][n - 1]; // @js:13",
  "} // @js:14",
];
