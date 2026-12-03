/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int[] FindRedundantConnection(int[][] edges) { // @js:1",
  "    var n = edges.Length; // @js:2",
  "    var parent = new int[n + 1]; // @js:3",
  "    for (var i = 0; i <= n; i++) parent[i] = i; // @js:4",
  "    int Root(int x) { // @js:5",
  "        while (parent[x] != x) x = parent[x]; // @js:6",
  "        return x; // @js:7",
  "    } // @js:8",
  "    foreach (var edge in edges) { // @js:9",
  "        var a = edge[0]; // @js:10",
  "        var b = edge[1]; // @js:11",
  "        var ra = Root(a); // @js:12",
  "        var rb = Root(b); // @js:13",
  "        if (ra == rb) { // @js:14",
  "            return edge; // @js:15",
  "        } // @js:16",
  "        parent[ra] = rb; // @js:17",
  "    } // @js:18",
  "    return new int[0]; // @js:19",
  "} // @js:20",
];
