/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int[] RecentCalls(int[] pings) { // @js:1",
  "    var q = new Queue<int>(); // @js:2",
  "    var counts = new List<int>(); // @js:3",
  "    var t = 0; // @js:4",
  "    var count = 0; // @js:5",
  "    for (var k = 0; k < pings.Length; k = k + 1) { // @js:6",
  "        t = pings[k]; // @js:7",
  "        q.Enqueue(t); // @js:8",
  "        while (q.Count > 0 && q.Peek() < t - 3000) { // @js:9",
  "            q.Dequeue(); // @js:10",
  "        } // @js:11",
  "        count = q.Count; // @js:12",
  "        counts.Add(count); // @js:13",
  "    } // @js:14",
  "    return counts.ToArray(); // @js:15",
  "} // @js:16",
];
