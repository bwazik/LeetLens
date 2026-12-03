/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static bool IsPalindrome(string s) { // @js:1",
  "    var text = s.ToLower(); // @js:2",
  "    bool IsAlnum(char ch) => (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9'); // @js:3",
  "    var l = 0; // @js:4",
  "    var r = text.Length - 1; // @js:5",
  "    while (l < r) { // @js:6",
  "        if (!IsAlnum(text[l])) { // @js:7",
  "            l = l + 1; // @js:8",
  "            continue; // @js:9",
  "        } // @js:10",
  "        if (!IsAlnum(text[r])) { // @js:11",
  "            r = r - 1; // @js:12",
  "            continue; // @js:13",
  "        } // @js:14",
  "        if (text[l] != text[r]) { // @js:15",
  "            return false; // @js:16",
  "        } // @js:17",
  "        l = l + 1; // @js:18",
  "        r = r - 1; // @js:19",
  "    } // @js:20",
  "    return true; // @js:21",
  "} // @js:22",
];
