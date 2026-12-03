/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int Search(int[] nums, int target) { // @js:1",
  "    var lo = 0; // @js:2",
  "    var hi = nums.Length - 1; // @js:3",
  "    while (lo <= hi) { // @js:4",
  "        var mid = (lo + hi) / 2; // @js:5",
  "        if (nums[mid] == target) { // @js:6",
  "            return mid; // @js:7",
  "        } // @js:8",
  "        var leftSorted = nums[lo] <= nums[mid]; // @js:9",
  "        if (leftSorted) { // @js:10",
  "            if (target >= nums[lo] && target < nums[mid]) hi = mid - 1; // @js:11",
  "            else lo = mid + 1; // @js:12",
  "        } else { // @js:13",
  "            if (target > nums[mid] && target <= nums[hi]) lo = mid + 1; // @js:14",
  "            else hi = mid - 1; // @js:15",
  "        } // @js:16",
  "    } // @js:17",
  "    return -1; // @js:18",
  "} // @js:19",
];
