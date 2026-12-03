/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int MaxSubArray(int[] nums) { // @js:1",
  "    var answer = 0; // @js:2",
  "    int Best(int lo, int hi) { // @js:3",
  "        if (hi - lo == 1) { // @js:4",
  "            return nums[lo]; // @js:5",
  "        } // @js:6",
  "        var mid = (lo + hi) / 2; // @js:7",
  "        var left = Best(lo, mid); // @js:8",
  "        var right = Best(mid, hi); // @js:9",
  "        var sum = 0; // @js:10",
  "        var leftBest = int.MinValue; // @js:11",
  "        var from = mid - 1; // @js:12",
  "        for (var i = mid - 1; i >= lo; i = i - 1) { // @js:13",
  "            sum = sum + nums[i]; // @js:14",
  "            if (sum > leftBest) { // @js:15",
  "                leftBest = sum; // @js:16",
  "                from = i; // @js:17",
  "            } // @js:18",
  "        } // @js:19",
  "        sum = 0; // @js:20",
  "        var rightBest = int.MinValue; // @js:21",
  "        var to = mid; // @js:22",
  "        for (var i = mid; i < hi; i = i + 1) { // @js:23",
  "            sum = sum + nums[i]; // @js:24",
  "            if (sum > rightBest) { // @js:25",
  "                rightBest = sum; // @js:26",
  "                to = i; // @js:27",
  "            } // @js:28",
  "        } // @js:29",
  "        var crossing = leftBest + rightBest; // @js:30",
  "        return Math.Max(left, Math.Max(right, crossing)); // @js:31",
  "    } // @js:32",
  "    answer = Best(0, nums.Length); // @js:33",
  "    return answer; // @js:34",
  "} // @js:35",
];
