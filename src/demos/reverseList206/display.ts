/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static ListNode ReverseList(ListNode head) { // @js:1",
  "    ListNode prev = null; // @js:2",
  "    ListNode curr = head; // @js:3",
  "    ListNode upcoming = null; // @js:4",
  "    while (curr != null) { // @js:5",
  "        upcoming = curr.next; // @js:6",
  "        curr.next = prev; // @js:7",
  "        prev = curr; // @js:8",
  "        curr = upcoming; // @js:9",
  "    } // @js:10",
  "    return prev; // @js:11",
  "} // @js:12",
];
