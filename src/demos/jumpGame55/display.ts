/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static bool CanJump(int[] nums) { // @js:1",
  "    var reach = 0; // @js:2",
  "    for (var i = 0; i < nums.Length; i++) { // @js:3",
  "        if (i > reach) { // @js:4",
  "            return false; // @js:5",
  "        } // @js:6",
  "        reach = Math.Max(reach, i + nums[i]); // @js:7",
  "    } // @js:8",
  "    return true; // @js:9",
  "} // @js:10",
];
