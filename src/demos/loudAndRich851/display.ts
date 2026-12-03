/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int[] LoudAndRich(int[][] richer, int[] quiet) { // @js:1",
  "    var n = quiet.Length; // @js:2",
  "    var richerThan = new List<int>[n]; // @js:3",
  "    for (var i = 0; i < n; i++) richerThan[i] = new List<int>(); // @js:4",
  "    foreach (var pair in richer) richerThan[pair[1]].Add(pair[0]); // @js:5",
  "    var answer = new int[n]; // @js:5",
  "    Array.Fill(answer, -1); // @js:6",
  "    var calls = 0; // @js:7",
  "    int Dfs(int person) { // @js:8",
  "        calls++; // @js:9",
  "        if (answer[person] != -1) { // @js:10",
  "            return answer[person]; // @js:11",
  "        } // @js:12",
  "        var best = person; // @js:13",
  "        foreach (var next in richerThan[person]) { // @js:14",
  "            var candidate = Dfs(next); // @js:15",
  "            if (quiet[candidate] < quiet[best]) best = candidate; // @js:16",
  "        } // @js:17",
  "        answer[person] = best; // @js:18",
  "        return best; // @js:19",
  "    } // @js:20",
  "    for (var i = 0; i < n; i++) Dfs(i); // @js:21",
  "    return answer; // @js:22",
  "} // @js:23",
];
