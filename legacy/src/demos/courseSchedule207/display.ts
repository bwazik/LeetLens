/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static bool CanFinish(int numCourses, int[][] prerequisites) { // @js:1",
  "    var indegree = new int[numCourses]; // @js:2",
  "    var after = new List<int>[numCourses]; // @js:3",
  "    for (var i = 0; i < numCourses; i++) after[i] = new List<int>(); // @js:4",
  "    foreach (var pair in prerequisites) { // @js:5",
  "        after[pair[1]].Add(pair[0]); // @js:6",
  "        indegree[pair[0]]++; // @js:7",
  "    } // @js:8",
  "    var order = new List<int>(); // @js:9",
  "    var queue = new Queue<int>(); // @js:10",
  "    for (var i = 0; i < numCourses; i++) if (indegree[i] == 0) queue.Enqueue(i); // @js:11",
  "    while (queue.Count > 0) { // @js:12",
  "        var course = queue.Dequeue(); // @js:13",
  "        order.Add(course); // @js:14",
  "        foreach (var next in after[course]) { // @js:15",
  "            indegree[next]--; // @js:16",
  "            if (indegree[next] == 0) { // @js:17",
  "                queue.Enqueue(next); // @js:18",
  "            } // @js:19",
  "        } // @js:20",
  "    } // @js:21",
  "    return order.Count == numCourses; // @js:22",
  "} // @js:23",
];
