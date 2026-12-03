/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static bool HasPathSum(TreeNode root, int targetSum) { // @js:1",
  "    var calls = 0; // @js:2",
  "    bool Go(TreeNode node, int remaining) { // @js:3",
  "        calls = calls + 1; // @js:4",
  "        var me = calls; // @js:5",
  "        var left = remaining - node.val; // @js:6",
  "        if (node.left == null && node.right == null) { // @js:7",
  "            return left == 0; // @js:8",
  "        } // @js:9",
  "        var found = false; // @js:10",
  "        if (node.left != null && Go(node.left, left)) found = true; // @js:11",
  "        if (!found && node.right != null && Go(node.right, left)) found = true; // @js:12",
  "        return found; // @js:13",
  "    } // @js:14",
  "    var result = Go(root, targetSum); // @js:15",
  "    return result; // @js:16",
  "} // @js:17",
];
