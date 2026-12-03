/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static TreeNode SearchBST(TreeNode root, int val) { // @js:1",
  "    var node = root; // @js:2",
  "    var comparisons = 0; // @js:3",
  "    while (node != null) { // @js:4",
  "        comparisons = comparisons + 1; // @js:5",
  "        if (val == node.value) { // @js:6",
  "            return node; // @js:7",
  "        } // @js:8",
  "        if (val < node.value) { // @js:9",
  "            node = node.left; // @js:10",
  "        } else { // @js:11",
  "            node = node.right; // @js:12",
  "        } // @js:13",
  "    } // @js:14",
  "    return null; // @js:15",
  "} // @js:16",
];
