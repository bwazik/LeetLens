/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It
 * is display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static int FindKthLargest(int[] nums, int k) { // @js:1",
  "    var h = new List<int>(); // @js:2",
  "    var i = 0; // @js:3",
  "    var parent = 0; // @js:4",
  "    var tmp = 0; // @js:5",
  "    for (var n = 0; n < nums.Length; n = n + 1) { // @js:6",
  "        h.Add(nums[n]); // @js:7",
  "        i = h.Count - 1; // @js:8",
  "        parent = (i - 1) / 2; // @js:9",
  "        while (i > 0 && h[parent] > h[i]) { // @js:10",
  "            tmp = h[parent]; // @js:11",
  "            h[parent] = h[i]; // @js:12",
  "            h[i] = tmp; // @js:13",
  "            i = parent; // @js:14",
  "            parent = (i - 1) / 2; // @js:15",
  "        } // @js:16",
  "        if (h.Count > k) { // @js:17",
  "            h[0] = h[h.Count - 1]; // @js:18",
  "            h.RemoveAt(h.Count - 1); // @js:19",
  "            i = 0; // @js:20",
  "            while (true) { // @js:21",
  "                var left = 2 * i + 1; // @js:22",
  "                var right = 2 * i + 2; // @js:23",
  "                var small = i; // @js:24",
  "                if (left < h.Count && h[left] < h[small]) small = left; // @js:25",
  "                if (right < h.Count && h[right] < h[small]) small = right; // @js:26",
  "                if (small == i) break; // @js:27",
  "                tmp = h[small]; // @js:28",
  "                h[small] = h[i]; // @js:29",
  "                h[i] = tmp; // @js:30",
  "                i = small; // @js:31",
  "            } // @js:32",
  "        } // @js:33",
  "    } // @js:34",
  "    return h[0]; // @js:35",
  "} // @js:36",
];
