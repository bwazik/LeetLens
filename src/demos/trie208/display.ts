/**
 * The C# the panel shows: the same algorithm, statement for statement.
 *
 * Each line carries `// @js:<n>` naming the shown line of SOURCE it mirrors. It is
 * display only - nothing here runs - and `display.test.ts` compares it to this
 * stored copy line for line.
 */
export const CSHARP = [
  "static List<bool> BuildTrie(string[] words, string[] queries) { // @js:1",
  "    var root = new TrieNode { parent = -1 }; // @js:2",
  "    var nodes = new List<TrieNode> { root }; // @js:3",
  "    var answers = new List<bool>(); // @js:4",
  "    foreach (var word in words) { // @js:5",
  "        var node = root; // @js:6",
  "        var fresh = 0; // @js:7",
  "        var shared = 0; // @js:8",
  "        foreach (var ch in word) { // @js:9",
  "            var made = !node.kids.ContainsKey(ch); // @js:10",
  "            if (made) { // @js:11",
  "                node.kids[ch] = new TrieNode { ch = ch, parent = nodes.Count - 1 }; // @js:12",
  "                nodes.Add(node.kids[ch]); // @js:13",
  "                fresh++; // @js:14",
  "            } else { // @js:15",
  "                shared++; // @js:16",
  "            } // @js:17",
  "            node = node.kids[ch]; // @js:18",
  "        } // @js:19",
  "        node.ends = true; // @js:20",
  "    } // @js:21",
  "    foreach (var query in queries) { // @js:22",
  "        var node = root; // @js:23",
  "        foreach (var ch in query) { // @js:24",
  "            node = node.kids[ch]; // @js:25",
  "        } // @js:26",
  "        answers.Add(node.ends); // @js:27",
  "    } // @js:28",
  "    return answers; // @js:29",
  "} // @js:30",
];
