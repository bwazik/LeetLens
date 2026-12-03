/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int LengthOfLongestSubstring(string s) { // @js:1",
  "    var last = new Dictionary<char, int>(); // @js:2",
  "    var l = 0; // @js:3",
  "    var best = 0; // @js:4",
  "    for (var r = 0; r < s.Length; r = r + 1) { // @js:5",
  "        var ch = s[r]; // @js:6",
  "        if (last.ContainsKey(ch) && last[ch] >= l) { // @js:7",
  "            l = last[ch] + 1; // @js:8",
  "        } // @js:9",
  "        last[ch] = r; // @js:10",
  "        best = Math.Max(best, r - l + 1); // @js:11",
  "    } // @js:12",
  "    return best; // @js:13",
  "} // @js:14",
];
