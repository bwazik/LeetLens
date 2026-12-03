/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static bool ContainsDuplicate(int[] nums) { // @js:1",
  "    var seen = new HashSet<int>(); // @js:2",
  "    var i = 0; // @js:3",
  "    var at = 0; // @js:4",
  "    while (i < nums.Length) { // @js:5",
  "        at = nums[i]; // @js:6",
  "        if (seen.Contains(at)) { // @js:7",
  "            return true; // @js:8",
  "        } // @js:9",
  "        seen.Add(at); // @js:10",
  "        i = i + 1; // @js:11",
  "    } // @js:12",
  "    return false; // @js:13",
  "} // @js:14",
];
