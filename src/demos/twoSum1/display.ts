/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int[] TwoSum(int[] nums, int target) { // @js:1",
  "    var seen = new Dictionary<int, int>(); // @js:2",
  "    var i = 0; // @js:3",
  "    var need = 0; // @js:4",
  "    while (i < nums.Length) { // @js:5",
  "        need = target - nums[i]; // @js:6",
  "        if (seen.ContainsKey(need)) { // @js:7",
  "            return new[] { seen[need], i }; // @js:8",
  "        } // @js:9",
  "        seen[nums[i]] = i; // @js:10",
  "        i = i + 1; // @js:11",
  "    } // @js:12",
  "    return new int[0]; // @js:13",
  "} // @js:14",
];
