-- Every problem the project already has, seeded from its own registry.
-- Idempotent: a row that exists (same LeetCode number) is left alone.

insert into public.problems (leetcode_number, slug, title, difficulty, content, editorial, leetcode_url, published)
values
  (394, 'decode-string', 'Decode String', null, '{"statement":[],"examples":[{"input":"s = 3[a]2[bc]","output":"aaabcbc"},{"input":"s = 3[a2[c]]","output":"accaccacc"},{"input":"s = 2[abc]3[cd]ef","output":"abcabccdcdcdef"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/decode-string/', true),
  (167, 'two-sum-ii-input-array-is-sorted', 'Two Sum II', null, '{"statement":[],"examples":[{"input":"numbers = 2, 7, 11, 15, target = 9","output":"[1, 2]"},{"input":"numbers = 2, 3, 4, target = 6","output":"[1, 3]"},{"input":"numbers = -1, 0, target = -1","output":"[1, 2]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/', true),
  (102, 'binary-tree-level-order-traversal', 'Level Order', null, '{"statement":[],"examples":[{"input":"tree = 3, 9, 20, null, null, 15, 7","output":"[[3], [9, 20], [15, 7]]"},{"input":"tree = 1","output":"[[1]]"},{"input":"tree = 1, 2, 3","output":"[[1], [2, 3]]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/binary-tree-level-order-traversal/', true),
  (1, 'two-sum', 'Two Sum', null, '{"statement":[],"examples":[{"input":"numbers = 2, 7, 11, 15, target = 9","output":"[0, 1]"},{"input":"numbers = 3, 2, 4, target = 6","output":"[1, 2]"},{"input":"numbers = 3, 3, target = 6","output":"[0, 1]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/two-sum/', true),
  (217, 'contains-duplicate', 'Contains Duplicate', null, '{"statement":[],"examples":[{"input":"numbers = 1, 2, 3, 1","output":"true"},{"input":"numbers = 1, 2, 3, 4","output":"false"},{"input":"numbers = 1, 1, 1, 3, 3, 4, 3, 2, 4, 2","output":"true"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/contains-duplicate/', true),
  (206, 'reverse-linked-list', 'Reverse Linked List', null, '{"statement":[],"examples":[{"input":"numbers = 1, 2, 3, 4, 5","output":"[5, 4, 3, 2, 1]"},{"input":"numbers = 1, 2","output":"[2, 1]"},{"input":"numbers = 5, 4, 3, 2, 1","output":"[1, 2, 3, 4, 5]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/reverse-linked-list/', true),
  (933, 'number-of-recent-calls', 'Number of Recent Calls', null, '{"statement":[],"examples":[{"input":"pings = 1, 100, 3001, 3002","output":"[1, 2, 3, 3]"},{"input":"pings = 1, 2, 3","output":"[1, 2, 3]"},{"input":"pings = 1, 5000","output":"[1, 1]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/number-of-recent-calls/', true),
  (215, 'kth-largest-element-in-an-array', 'Kth Largest Element', null, '{"statement":[],"examples":[{"input":"numbers = 3, 2, 1, 5, 6, 4, k = 2","output":"5"},{"input":"numbers = 5, 1, 5, 2, k = 3","output":"2"},{"input":"numbers = 1, 2, k = 1","output":"2"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/kth-largest-element-in-an-array/', true),
  (700, 'search-in-a-binary-search-tree', 'Search in a BST', null, '{"statement":[],"examples":[{"input":"values = 8, 4, 12, 2, 6, 10, 14, target = 4","output":"[2, 4, 6]"},{"input":"values = 8, 4, 12, 2, 6, 10, 14, target = 6","output":"[6]"},{"input":"values = 8, 4, 12, target = 9","output":"[]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/search-in-a-binary-search-tree/', true),
  (207, 'course-schedule', 'Course Schedule', null, '{"statement":[],"examples":[{"input":"numCourses = 6, prerequisites = 3,0 4,0 5,3 5,4 1,2 2,1","output":"false"},{"input":"numCourses = 3, prerequisites = 1,0 2,1","output":"true"},{"input":"numCourses = 2, prerequisites = 1,0 0,1","output":"false"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/course-schedule/', true),
  (200, 'number-of-islands', 'Number of Islands', null, '{"statement":[],"examples":[{"input":"grid = 1100 1001 0011 0100","output":"3"},{"input":"grid = 101 010","output":"3"},{"input":"grid = 1110 0100","output":"1"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/number-of-islands/', true),
  (208, 'implement-trie-prefix-tree', 'Implement Trie', null, '{"statement":[],"examples":[{"input":"words = app, apple, queries = app, appl","output":"true,false"},{"input":"words = car, card, queries = car, ca","output":"true,false"},{"input":"words = a, queries = a, b","output":"true,false"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/implement-trie-prefix-tree/', true),
  (48, 'rotate-image', 'Rotate Image', null, '{"statement":[],"examples":[{"input":"matrix = 1,2,3,4 5,6,7,8 9,10,11,12 13,14,15,16","output":"13,9,5,1 14,10,6,2 15,11,7,3 16,12,8,4"},{"input":"matrix = 1,2 3,4","output":"3,1 4,2"},{"input":"matrix = 1,2,3 4,5,6 7,8,9","output":"7,4,1 8,5,2 9,6,3"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/rotate-image/', true),
  (684, 'redundant-connection', 'Redundant Connection', null, '{"statement":[],"examples":[{"input":"edges = 1-2, 3-4, 2-3, 5-6, 4-5, 6-1","output":"[6,1]"},{"input":"edges = 1-2, 1-3, 2-3","output":"[2,3]"},{"input":"edges = 1-2, 2-3, 3-4, 1-4, 1-5","output":"[1,4]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/redundant-connection/', true),
  (125, 'valid-palindrome', 'Valid Palindrome', null, '{"statement":[],"examples":[{"input":"text = never odd or even","output":"true"},{"input":"text = race a car","output":"false"},{"input":"text = 0P","output":"false"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/valid-palindrome/', true),
  (33, 'search-in-rotated-sorted-array', 'Search in Rotated Sorted Array', null, '{"statement":[],"examples":[{"input":"nums = 4, 5, 6, 7, 0, 1, 2, target = 0","output":"4"},{"input":"nums = 4, 5, 6, 7, 0, 1, 2, target = 3","output":"-1"},{"input":"nums = 1, target = 0","output":"-1"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/search-in-rotated-sorted-array/', true),
  (912, 'sort-an-array', 'Sort an Array', null, '{"statement":[],"examples":[{"input":"nums = 5, 2, 3, 1, 4, 6, 8, 7","output":"1,2,3,4,5,6,7,8"},{"input":"nums = 5, 1, 1, 2, 0, 0","output":"0,0,1,1,2,5"},{"input":"nums = 3, 1, 4, 2","output":"1,2,3,4"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/sort-an-array/', true),
  (509, 'fibonacci-number', 'Fibonacci Number', null, '{"statement":[],"examples":[{"input":"n = 4","output":"3"},{"input":"n = 2","output":"1"},{"input":"n = 3","output":"2"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/fibonacci-number/', true),
  (46, 'permutations', 'Permutations', null, '{"statement":[],"examples":[{"input":"nums = 1, 2, 3","output":"[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]"},{"input":"nums = 5, 6, 7","output":"[[5,6,7],[5,7,6],[6,5,7],[6,7,5],[7,5,6],[7,6,5]]"},{"input":"nums = 0, 2, 9","output":"[[0,2,9],[0,9,2],[2,0,9],[2,9,0],[9,0,2],[9,2,0]]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/permutations/', true),
  (53, 'maximum-subarray', 'Maximum Subarray', null, '{"statement":[],"examples":[{"input":"nums = -2, 1, -3, 4, -1, 2","output":"5"},{"input":"nums = -2, 1","output":"1"},{"input":"nums = -3, -1, -2","output":"-1"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/maximum-subarray/', true),
  (3, 'longest-substring-without-repeating-characters', 'Longest Substring Without Repeating', null, '{"statement":[],"examples":[{"input":"s = abcabcbb","output":"3"},{"input":"s = bbbbb","output":"1"},{"input":"s = pwwkew","output":"3"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/longest-substring-without-repeating-characters/', true),
  (62, 'unique-paths', 'Unique Paths', null, '{"statement":[],"examples":[{"input":"m = 3, n = 7","output":"28"},{"input":"m = 3, n = 2","output":"3"},{"input":"m = 1, n = 1","output":"1"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/unique-paths/', true),
  (55, 'jump-game', 'Jump Game', null, '{"statement":[],"examples":[{"input":"nums = 2,3,1,1,4","output":"true"},{"input":"nums = 3,2,1,0,4","output":"false"},{"input":"nums = 0","output":"true"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/jump-game/', true),
  (994, 'rotting-oranges', 'Rotting Oranges', null, '{"statement":[],"examples":[{"input":"grid = 2,1,1 1,1,0 0,1,1","output":"4"},{"input":"grid = 2,1,1 0,1,1 1,0,1","output":"-1"},{"input":"grid = 0,2","output":"0"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/rotting-oranges/', true),
  (112, 'path-sum', 'Path Sum', null, '{"statement":[],"examples":[{"input":"tree = 5,4,8,11,#,#,#,7,2, target = 22","output":"true"},{"input":"tree = 1,2,3, target = 5","output":"false"},{"input":"tree = 1,2, target = 1","output":"false"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/path-sum/', true),
  (851, 'loud-and-rich', 'Loud and Rich', null, '{"statement":[],"examples":[{"input":"richer = 1,0 2,1 3,1, quiet = 3,2,5,4","output":"[1, 1, 2, 3]"},{"input":"richer = , quiet = 0","output":"[0]"},{"input":"richer = 1,0, quiet = 5,1","output":"[1, 1]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/loud-and-rich/', true),
  (191, 'number-of-1-bits', 'Number of 1 Bits', null, '{"statement":[],"examples":[{"input":"n = 11","output":"3"},{"input":"n = 128","output":"1"},{"input":"n = 255","output":"8"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/number-of-1-bits/', true),
  (9, 'palindrome-number', 'Palindrome Number', null, '{"statement":[],"examples":[{"input":"x = 121","output":"true"},{"input":"x = -121","output":"false"},{"input":"x = 10","output":"false"},{"input":"x = 12321","output":"true"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/palindrome-number/', true),
  (155, 'min-stack', 'Min Stack', null, '{"statement":[],"examples":[{"input":"ops = push 5, push 3, push 7, min, pop, min","output":"[3, 3]"},{"input":"ops = push -2, push 0, push -3, min, pop, min, pop, min","output":"[-3, -2, -2]"},{"input":"ops = push 1, push 1, min, pop, min","output":"[1, 1]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/min-stack/', true),
  (54, 'spiral-matrix', 'Spiral Matrix', null, '{"statement":[],"examples":[{"input":"grid = 1,2,3 4,5,6 7,8,9","output":"[1, 2, 3, 6, 9, 8, 7, 4, 5]"},{"input":"grid = 1,2 3,4","output":"[1, 2, 4, 3]"},{"input":"grid = 1,2,3","output":"[1, 2, 3]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/spiral-matrix/', true),
  (150, 'evaluate-reverse-polish-notation', 'Evaluate Reverse Polish Notation', null, '{"statement":[],"examples":[{"input":"tokens = [\"2\",\"1\",\"+\",\"3\",\"*\"]","output":"9"},{"input":"tokens = [\"4\",\"13\",\"5\",\"/\",\"+\"]","output":"6"},{"input":"tokens = [\"10\",\"6\",\"9\",\"3\",\"+\",\"-11\",\"*\",\"/\",\"*\",\"17\",\"+\",\"5\",\"+\"]","output":"22"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/evaluate-reverse-polish-notation/', true),
  (739, 'daily-temperatures', 'Daily Temperatures', null, '{"statement":[],"examples":[{"input":"temperatures = [73,74,75,71,69,72,76,73]","output":"[1,1,4,2,1,1,0,0]"},{"input":"temperatures = [30,40,50,60]","output":"[1,1,1,0]"},{"input":"temperatures = [30,60,90]","output":"[1,1,0]"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/daily-temperatures/', true),
  (84, 'largest-rectangle-in-histogram', 'Largest Rectangle in Histogram', null, '{"statement":[],"examples":[{"input":"heights = [2,1,5,6,2,3]","output":"10"},{"input":"heights = [2,4]","output":"4"}],"constraints":[]}'::jsonb, null, 'https://leetcode.com/problems/largest-rectangle-in-histogram/', true)
on conflict (leetcode_number) do nothing;

insert into public.tags (slug, name)
values
  ('two-pointers', 'Two Pointers'),
  ('breadth-first-search', 'Breadth First Search'),
  ('design', 'Design'),
  ('binary-search', 'Binary Search'),
  ('topological-sort', 'Topological Sort'),
  ('depth-first-search', 'Depth First Search'),
  ('simulation', 'Simulation'),
  ('sorting', 'Sorting'),
  ('recursion', 'Recursion'),
  ('backtracking', 'Backtracking'),
  ('divide-and-conquer', 'Divide and Conquer'),
  ('sliding-window', 'Sliding Window'),
  ('dynamic-programming', 'Dynamic Programming'),
  ('greedy', 'Greedy'),
  ('bit-manipulation', 'Bit Manipulation'),
  ('math', 'Math'),
  ('monotonic-stack', 'Monotonic Stack')
on conflict (slug) do nothing;


insert into public.problem_tags (problem_id, tag_id)
select p.id, t.id
from (values
  ('two-sum-ii-input-array-is-sorted', 'Two Pointers'),
  ('binary-tree-level-order-traversal', 'Breadth First Search'),
  ('number-of-recent-calls', 'Design'),
  ('search-in-a-binary-search-tree', 'Binary Search'),
  ('course-schedule', 'Topological Sort'),
  ('number-of-islands', 'Depth First Search'),
  ('rotate-image', 'Simulation'),
  ('valid-palindrome', 'Two Pointers'),
  ('search-in-rotated-sorted-array', 'Binary Search'),
  ('sort-an-array', 'Sorting'),
  ('fibonacci-number', 'Recursion'),
  ('permutations', 'Backtracking'),
  ('maximum-subarray', 'Divide and Conquer'),
  ('longest-substring-without-repeating-characters', 'Sliding Window'),
  ('unique-paths', 'Dynamic Programming'),
  ('jump-game', 'Greedy'),
  ('rotting-oranges', 'Breadth First Search'),
  ('path-sum', 'Depth First Search'),
  ('loud-and-rich', 'Topological Sort'),
  ('number-of-1-bits', 'Bit Manipulation'),
  ('palindrome-number', 'Math'),
  ('min-stack', 'Design'),
  ('spiral-matrix', 'Simulation'),
  ('evaluate-reverse-polish-notation', 'Design'),
  ('daily-temperatures', 'Monotonic Stack'),
  ('largest-rectangle-in-histogram', 'Monotonic Stack')
) as pair(slug, tag_name)
join public.problems p on p.slug = pair.slug
join public.tags t on t.name = pair.tag_name
on conflict do nothing;
