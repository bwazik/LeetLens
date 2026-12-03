/**
 * The C# listing for 102: display-only, mirroring SOURCE line for line through
 * `// @js:<n>` markers. Nothing runs this; it is what the reader reads.
 */
export const CSHARP = [
  "static IList<IList<int>> LevelOrder(TreeNode root) { // @js:1",
  "    var levels = new List<IList<int>>(); // @js:2",
  "    if (root == null) return levels; // @js:3",
  "    var queue = new Queue<TreeNode>(); // @js:4",
  "    queue.Enqueue(root); // @js:4",
  "    var level = new List<int>(); // @js:5",
  "    var remaining = 1; // @js:6",
  "    while (queue.Count > 0) { // @js:7",
  "        var node = queue.Dequeue(); // @js:8",
  "        level.Add(node.val); // @js:9",
  "        remaining = remaining - 1; // @js:10",
  "        if (node.left != null) queue.Enqueue(node.left); // @js:11",
  "        if (node.right != null) queue.Enqueue(node.right); // @js:12",
  "        if (remaining == 0) { // @js:13",
  "            levels.Add(level); // @js:14",
  "            level = new List<int>(); // @js:15",
  "            remaining = queue.Count; // @js:16",
  "        } // @js:17",
  "    } // @js:18",
  "    return levels; // @js:19",
  "} // @js:20",
];
