/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int Fib(int n) { // @js:1",
  "    var memo = new Dictionary<int, int>(); // @js:2",
  "    var calls = 0; // @js:3",
  "    int Go(int k) { // @js:4",
  "        calls = calls + 1; // @js:5",
  "        if (memo.ContainsKey(k)) { // @js:6",
  "            return memo[k]; // @js:7",
  "        } // @js:8",
  "        var value = k; // @js:9",
  "        if (k >= 2) { // @js:10",
  "            value = Go(k - 1) + Go(k - 2); // @js:11",
  "        } // @js:12",
  "        memo[k] = value; // @js:13",
  "        return value; // @js:14",
  "    } // @js:15",
  "    var result = Go(n); // @js:16",
  "    return result; // @js:17",
  "} // @js:18",
];
