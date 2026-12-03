/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static bool IsPalindrome(int x) { // @js:1",
  "    if (x < 0 || (x % 10 == 0 && x != 0)) { // @js:2",
  "        return false; // @js:3",
  "    } // @js:4",
  "    var rev = 0; // @js:5",
  "    while (x > rev) { // @js:6",
  "        rev = rev * 10 + (x % 10); // @js:7",
  "        x = x / 10; // @js:8",
  "    } // @js:9",
  "    return rev == x || rev / 10 == x; // @js:10",
  "} // @js:11",
];
