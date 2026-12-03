/**
 * The C# the panel shows: the same design, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static List<int> RunMinStack(string[] ops) { // @js:1",
  "    var items = new List<int>(); // @js:2",
  "    var mins = new List<int>(); // @js:3",
  "    var answers = new List<int>(); // @js:4",
  "    for (var k = 0; k < ops.Length; k++) { // @js:5",
  "        var op = ops[k]; // @js:6",
  '        if (op.StartsWith("push")) { // @js:7',
  "            var x = int.Parse(op.Split(' ')[1]); // @js:8",
  "            items.Add(x); // @js:9",
  "            mins.Add(mins.Count == 0 ? x : Math.Min(x, mins[mins.Count - 1])); // @js:10",
  '        } else if (op == "pop") { // @js:11',
  "            items.RemoveAt(items.Count - 1); // @js:12",
  "            mins.RemoveAt(mins.Count - 1); // @js:13",
  "        } else { // @js:14",
  "            answers.Add(mins[mins.Count - 1]); // @js:15",
  "        } // @js:16",
  "    } // @js:17",
  "    return answers; // @js:18",
  "} // @js:19",
];
