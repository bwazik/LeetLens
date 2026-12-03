/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static IList<IList<int>> Permute(int[] nums) { // @js:1",
  "    var used = new bool[nums.Length]; // @js:2",
  "    var path = new List<int>(); // @js:3",
  "    var found = new List<IList<int>>(); // @js:4",
  "    void Go() { // @js:5",
  "        if (path.Count == nums.Length) { // @js:6",
  "            found.Add(path.ToList()); // @js:7",
  "            return; // @js:8",
  "        } // @js:9",
  "        for (var i = 0; i < nums.Length; i = i + 1) { // @js:10",
  "            if (used[i]) continue; // @js:11",
  "            used[i] = true; // @js:12",
  "            path.Add(nums[i]); // @js:13",
  "            Go(); // @js:14",
  "            path.RemoveAt(path.Count - 1); // @js:15",
  "            used[i] = false; // @js:16",
  "        } // @js:17",
  "    } // @js:18",
  "    Go(); // @js:19",
  "    return found; // @js:20",
  "} // @js:21",
];
