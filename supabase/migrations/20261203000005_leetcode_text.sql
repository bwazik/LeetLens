-- Copied verbatim from LeetCode's public GraphQL API (question.content, question.difficulty,
-- question.solution.content) on 2026-12-03, for the 30 problems that shipped with no statement.
-- Editorial is Premium-locked on 28 of the 30: the API returns content: null and paidOnly: true.

-- Problem text copied verbatim from LeetCode (https://leetcode.com/problems/<slug>/)
-- for every problem whose statement was empty. Statement, examples and constraints keep
-- the same shape the first three rows use; difficulty is LeetCode's own.

update problems set
  content = jsonb_build_object(
    'statement', $q0ce5099a$["Given a string s, find the length of the longest substring without duplicate characters."]$q0ce5099a$::jsonb,
    'examples', $q45c39131$[{"input": "s = \"abcabcbb\"", "output": "3", "explanation": "The answer is \"abc\", with the length of 3. Note that \"bca\" and \"cab\" are also correct answers."}, {"input": "s = \"bbbbb\"", "output": "1", "explanation": "The answer is \"b\", with the length of 1."}, {"input": "s = \"pwwkew\"", "output": "3", "explanation": "The answer is \"wke\", with the length of 3.\nNotice that the answer must be a substring, \"pwke\" is a subsequence and not a substring."}]$q45c39131$::jsonb,
    'constraints', $q6a0fac42$["0 <= s.length <= 10^5", "s consists of English letters, digits, symbols and spaces."]$q6a0fac42$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'longest-substring-without-repeating-characters';

update problems set
  content = jsonb_build_object(
    'statement', $q69402a73$["Given an integer x, return true if x is a palindrome, and false otherwise.", "Follow up: Could you solve it without converting the integer to a string?"]$q69402a73$::jsonb,
    'examples', $qd967b2f1$[{"input": "x = 121", "output": "true", "explanation": "121 reads as 121 from left to right and from right to left."}, {"input": "x = -121", "output": "false", "explanation": "From left to right, it reads -121. From right to left, it becomes 121-. Therefore it is not a palindrome."}, {"input": "x = 10", "output": "false", "explanation": "Reads 01 from right to left. Therefore it is not a palindrome."}]$qd967b2f1$::jsonb,
    'constraints', $q6d96d5c1$["-2^31 <= x <= 2^31 - 1"]$q6d96d5c1$::jsonb
  ),
  difficulty = 'easy',
  updated_at = now()
where slug = 'palindrome-number';

update problems set
  content = jsonb_build_object(
    'statement', $q2272f0a0$["There is an integer array nums sorted in ascending order (with distinct values).", "Prior to being passed to your function, nums is possibly left rotated at an unknown index k (1 <= k < nums.length) such that the resulting array is [nums[k], nums[k+1], ..., nums[n-1], nums[0], nums[1], ..., nums[k-1]] (0-indexed). For example, [0,1,2,4,5,6,7] might be left rotated by 3 indices and become [4,5,6,7,0,1,2].", "Given the array nums after the possible rotation and an integer target, return the index of target if it is in nums, or -1 if it is not in nums.", "You must write an algorithm with O(log n) runtime complexity."]$q2272f0a0$::jsonb,
    'examples', $qe00a7ac9$[{"input": "nums = [4,5,6,7,0,1,2], target = 0", "output": "4"}, {"input": "nums = [4,5,6,7,0,1,2], target = 3", "output": "-1"}, {"input": "nums = [1], target = 0", "output": "-1"}]$qe00a7ac9$::jsonb,
    'constraints', $qb71442e8$["1 <= nums.length <= 5000", "-10^4 <= nums[i] <= 10^4", "All values of nums are unique.", "nums is an ascending array that is possibly rotated.", "-10^4 <= target <= 10^4"]$qb71442e8$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'search-in-rotated-sorted-array';

update problems set
  content = jsonb_build_object(
    'statement', $q3de7b642$["Given an array nums of distinct integers, return all the possible permutations. You can return the answer in any order."]$q3de7b642$::jsonb,
    'examples', $q6f83a197$[{"input": "nums = [1,2,3]", "output": "[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]"}, {"input": "nums = [0,1]", "output": "[[0,1],[1,0]]"}, {"input": "nums = [1]", "output": "[[1]]"}]$q6f83a197$::jsonb,
    'constraints', $q00c0f2c7$["1 <= nums.length <= 6", "-10 <= nums[i] <= 10", "All the integers of nums are unique."]$q00c0f2c7$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'permutations';

update problems set
  content = jsonb_build_object(
    'statement', $q76af9435$["You are given an n x n 2D matrix representing an image, rotate the image by 90 degrees (clockwise).", "You have to rotate the image in-place, which means you have to modify the input 2D matrix directly. DO NOT allocate another 2D matrix and do the rotation."]$q76af9435$::jsonb,
    'examples', $q30a83538$[{"input": "matrix = [[1,2,3],[4,5,6],[7,8,9]]", "output": "[[7,4,1],[8,5,2],[9,6,3]]"}, {"input": "matrix = [[5,1,9,11],[2,4,8,10],[13,3,6,7],[15,14,12,16]]", "output": "[[15,13,2,5],[14,3,4,1],[12,6,8,9],[16,7,10,11]]"}]$q30a83538$::jsonb,
    'constraints', $qbaecfa5e$["n == matrix.length == matrix[i].length", "1 <= n <= 20", "-1000 <= matrix[i][j] <= 1000"]$qbaecfa5e$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'rotate-image';

update problems set
  content = jsonb_build_object(
    'statement', $q66c43c00$["Given an integer array nums, find the subarray with the largest sum, and return its sum.", "Follow up: If you have figured out the O(n) solution, try coding another solution using the divide and conquer approach, which is more subtle."]$q66c43c00$::jsonb,
    'examples', $qd283e3b4$[{"input": "nums = [-2,1,-3,4,-1,2,1,-5,4]", "output": "6", "explanation": "The subarray [4,-1,2,1] has the largest sum 6."}, {"input": "nums = [1]", "output": "1", "explanation": "The subarray [1] has the largest sum 1."}, {"input": "nums = [5,4,-1,7,8]", "output": "23", "explanation": "The subarray [5,4,-1,7,8] has the largest sum 23."}]$qd283e3b4$::jsonb,
    'constraints', $q3ee695f5$["1 <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"]$q3ee695f5$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'maximum-subarray';

update problems set
  content = jsonb_build_object(
    'statement', $qda0a52b9$["Given an m x n matrix, return all elements of the matrix in spiral order."]$qda0a52b9$::jsonb,
    'examples', $q46e4c25e$[{"input": "matrix = [[1,2,3],[4,5,6],[7,8,9]]", "output": "[1,2,3,6,9,8,7,4,5]"}, {"input": "matrix = [[1,2,3,4],[5,6,7,8],[9,10,11,12]]", "output": "[1,2,3,4,8,12,11,10,9,5,6,7]"}]$q46e4c25e$::jsonb,
    'constraints', $q1d5c3b93$["m == matrix.length", "n == matrix[i].length", "1 <= m, n <= 10", "-100 <= matrix[i][j] <= 100"]$q1d5c3b93$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'spiral-matrix';

update problems set
  content = jsonb_build_object(
    'statement', $q06942afe$["You are given an integer array nums. You are initially positioned at the array's first index, and each element in the array represents your maximum jump length at that position.", "Return true if you can reach the last index, or false otherwise."]$q06942afe$::jsonb,
    'examples', $q802a1049$[{"input": "nums = [2,3,1,1,4]", "output": "true", "explanation": "Jump 1 step from index 0 to 1, then 3 steps to the last index."}, {"input": "nums = [3,2,1,0,4]", "output": "false", "explanation": "You will always arrive at index 3 no matter what. Its maximum jump length is 0, which makes it impossible to reach the last index."}]$q802a1049$::jsonb,
    'constraints', $q1addedfa$["1 <= nums.length <= 10^4", "0 <= nums[i] <= 10^5"]$q1addedfa$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'jump-game';

update problems set
  content = jsonb_build_object(
    'statement', $q15b6afb0$["There is a robot on an m x n grid. The robot is initially located at the top-left corner (i.e., grid[0][0]). The robot tries to move to the bottom-right corner (i.e., grid[m - 1][n - 1]). The robot can only move either down or right at any point in time.", "Given the two integers m and n, return the number of possible unique paths that the robot can take to reach the bottom-right corner.", "The test cases are generated so that the answer will be less than or equal to 2 * 10^9."]$q15b6afb0$::jsonb,
    'examples', $q5bb96c83$[{"input": "m = 3, n = 7", "output": "28"}, {"input": "m = 3, n = 2", "output": "3", "explanation": "From the top-left corner, there are a total of 3 ways to reach the bottom-right corner:\n1. Right -> Down -> Down\n2. Down -> Down -> Right\n3. Down -> Right -> Down"}]$q5bb96c83$::jsonb,
    'constraints', $qe25f2215$["1 <= m, n <= 100"]$qe25f2215$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'unique-paths';

update problems set
  content = jsonb_build_object(
    'statement', $q72c3c6d9$["Given an array of integers heights representing the histogram's bar height where the width of each bar is 1, return the area of the largest rectangle in the histogram."]$q72c3c6d9$::jsonb,
    'examples', $qb4d15249$[{"input": "heights = [2,1,5,6,2,3]", "output": "10", "explanation": "The above is a histogram where width of each bar is 1.\nThe largest rectangle is shown in the red area, which has an area = 10 units."}, {"input": "heights = [2,4]", "output": "4"}]$qb4d15249$::jsonb,
    'constraints', $qec6cc6c4$["1 <= heights.length <= 10^5", "0 <= heights[i] <= 10^4"]$qec6cc6c4$::jsonb
  ),
  difficulty = 'hard',
  updated_at = now()
where slug = 'largest-rectangle-in-histogram';

update problems set
  content = jsonb_build_object(
    'statement', $q962d36b5$["Given the root of a binary tree, return the level order traversal of its nodes' values. (i.e., from left to right, level by level)."]$q962d36b5$::jsonb,
    'examples', $qf82a3d83$[{"input": "root = [3,9,20,null,null,15,7]", "output": "[[3],[9,20],[15,7]]"}, {"input": "root = [1]", "output": "[[1]]"}, {"input": "root = []", "output": "[]"}]$qf82a3d83$::jsonb,
    'constraints', $q35685573$["The number of nodes in the tree is in the range [0, 2000].", "-1000 <= Node.val <= 1000"]$q35685573$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'binary-tree-level-order-traversal';

update problems set
  content = jsonb_build_object(
    'statement', $qaa5c93cf$["Given the root of a binary tree and an integer targetSum, return true if the tree has a root-to-leaf path such that adding up all the values along the path equals targetSum.", "A leaf is a node with no children."]$qaa5c93cf$::jsonb,
    'examples', $qfd5176c0$[{"input": "root = [5,4,8,11,null,13,4,7,2,null,null,null,1], targetSum = 22", "output": "true", "explanation": "The root-to-leaf path with the target sum is shown."}, {"input": "root = [1,2,3], targetSum = 5", "output": "false", "explanation": "There are two root-to-leaf paths in the tree:\n(1 --> 2): The sum is 3.\n(1 --> 3): The sum is 4.\nThere is no root-to-leaf path with sum = 5."}, {"input": "root = [], targetSum = 0", "output": "false", "explanation": "Since the tree is empty, there are no root-to-leaf paths."}]$qfd5176c0$::jsonb,
    'constraints', $q4bb1225e$["The number of nodes in the tree is in the range [0, 5000].", "-1000 <= Node.val <= 1000", "-1000 <= targetSum <= 1000"]$q4bb1225e$::jsonb
  ),
  difficulty = 'easy',
  updated_at = now()
where slug = 'path-sum';

update problems set
  content = jsonb_build_object(
    'statement', $q153fa4cf$["You are given an array of strings tokens that represents an arithmetic expression in a Reverse Polish Notation.", "Evaluate the expression. Return an integer that represents the value of the expression.", "Note that:", "- The valid operators are '+', '-', '*', and '/'.", "- Each operand may be an integer or another expression.", "- The division between two integers always truncates toward zero.", "- There will not be any division by zero.", "- The input represents a valid arithmetic expression in a reverse polish notation.", "- The answer and all the intermediate calculations can be represented in a 32-bit integer."]$q153fa4cf$::jsonb,
    'examples', $q08435566$[{"input": "tokens = [\"2\",\"1\",\"+\",\"3\",\"*\"]", "output": "9", "explanation": "((2 + 1) * 3) = 9"}, {"input": "tokens = [\"4\",\"13\",\"5\",\"/\",\"+\"]", "output": "6", "explanation": "(4 + (13 / 5)) = 6"}, {"input": "tokens = [\"10\",\"6\",\"9\",\"3\",\"+\",\"-11\",\"*\",\"/\",\"*\",\"17\",\"+\",\"5\",\"+\"]", "output": "22", "explanation": "((10 * (6 / ((9 + 3) * -11))) + 17) + 5\n= ((10 * (6 / (12 * -11))) + 17) + 5\n= ((10 * (6 / -132)) + 17) + 5\n= ((10 * 0) + 17) + 5\n= (0 + 17) + 5\n= 17 + 5\n= 22"}]$q08435566$::jsonb,
    'constraints', $q657c48df$["1 <= tokens.length <= 10^4", "tokens[i] is either an operator: \"+\", \"-\", \"*\", or \"/\", or an integer in the range [-200, 200]."]$q657c48df$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'evaluate-reverse-polish-notation';

update problems set
  content = jsonb_build_object(
    'statement', $q66215fa1$["Design a stack that supports push, pop, top, and retrieving the minimum element in constant time.", "Implement the MinStack class:", "- MinStack() initializes the stack object.", "- void push(int value) pushes the element value onto the stack.", "- void pop() removes the element on the top of the stack.", "- int top() gets the top element of the stack.", "- int getMin() retrieves the minimum element in the stack.", "You must implement a solution with O(1) time complexity for each function."]$q66215fa1$::jsonb,
    'examples', $q8b3a53c6$[{"input": "[\"MinStack\",\"push\",\"push\",\"push\",\"getMin\",\"pop\",\"top\",\"getMin\"]\n[[],[-2],[0],[-3],[],[],[],[]]", "output": "[null,null,null,null,-3,null,0,-2]", "explanation": "MinStack minStack = new MinStack();\nminStack.push(-2);\nminStack.push(0);\nminStack.push(-3);\nminStack.getMin(); // return -3\nminStack.pop();\nminStack.top(); // return 0\nminStack.getMin(); // return -2"}]$q8b3a53c6$::jsonb,
    'constraints', $qa4143380$["-2^31 <= val <= 2^31 - 1", "Methods pop, top and getMin operations will always be called on non-empty stacks.", "At most 3 * 10^4 calls will be made to push, pop, top, and getMin."]$qa4143380$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'min-stack';

update problems set
  content = jsonb_build_object(
    'statement', $qf182cc28$["You are given a 1-indexed array of integers numbers that is already sorted in non-decreasing order.", "Find two numbers such that they add up to a specific target number. Let these two numbers be numbers[index_1] and numbers[index_2] where 1 <= index_1 < index_2 <= numbers.length.", "Return the indices of the two numbers index_1 and index_2 as an integer array [index_1, index_2] of length 2.", "The tests are generated such that there is exactly one solution. You may not use the same element twice.", "Your solution must use only constant extra space."]$qf182cc28$::jsonb,
    'examples', $q26c1c97b$[{"input": "numbers = [2,7,11,15], target = 9", "output": "[1,2]", "explanation": "The sum of 2 and 7 is 9. Therefore, index_1 = 1, index_2 = 2. We return [1, 2]."}, {"input": "numbers = [2,3,4], target = 6", "output": "[1,3]", "explanation": "The sum of 2 and 4 is 6. Therefore index_1 = 1, index_2 = 3. We return [1, 3]."}, {"input": "numbers = [-1,0], target = -1", "output": "[1,2]", "explanation": "The sum of -1 and 0 is -1. Therefore index_1 = 1, index_2 = 2. We return [1, 2]."}]$q26c1c97b$::jsonb,
    'constraints', $q1a848605$["2 <= numbers.length <= 3 * 10^4", "-1000 <= numbers[i] <= 1000", "numbers is sorted in non-decreasing order.", "-1000 <= target <= 1000", "The tests are generated such that there is exactly one solution."]$q1a848605$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'two-sum-ii-input-array-is-sorted';

update problems set
  content = jsonb_build_object(
    'statement', $q93dd8ec3$["Given a positive integer n, write a function that returns the number of set bits in its binary representation (also known as the Hamming weight).", "Follow up: If this function is called many times, how would you optimize it?"]$q93dd8ec3$::jsonb,
    'examples', $q0116423d$[{"input": "n = 11", "output": "3", "explanation": "The input binary string 1011 has a total of three set bits."}, {"input": "n = 128", "output": "1", "explanation": "The input binary string 10000000 has a total of one set bit."}, {"input": "n = 2147483645", "output": "30", "explanation": "The input binary string 1111111111111111111111111111101 has a total of thirty set bits."}]$q0116423d$::jsonb,
    'constraints', $qaf9fa8a2$["1 <= n <= 2^31 - 1"]$qaf9fa8a2$::jsonb
  ),
  difficulty = 'easy',
  updated_at = now()
where slug = 'number-of-1-bits';

update problems set
  content = jsonb_build_object(
    'statement', $q10111c1d$["Given an m x n 2D binary grid grid which represents a map of '1's (land) and '0's (water), return the number of islands.", "An island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically. You may assume all four edges of the grid are all surrounded by water."]$q10111c1d$::jsonb,
    'examples', $q38e15326$[{"input": "grid = [\n[\"1\",\"1\",\"1\",\"1\",\"0\"],\n[\"1\",\"1\",\"0\",\"1\",\"0\"],\n[\"1\",\"1\",\"0\",\"0\",\"0\"],\n[\"0\",\"0\",\"0\",\"0\",\"0\"]\n]", "output": "1"}, {"input": "grid = [\n[\"1\",\"1\",\"0\",\"0\",\"0\"],\n[\"1\",\"1\",\"0\",\"0\",\"0\"],\n[\"0\",\"0\",\"1\",\"0\",\"0\"],\n[\"0\",\"0\",\"0\",\"1\",\"1\"]\n]", "output": "3"}]$q38e15326$::jsonb,
    'constraints', $qa79b4c93$["m == grid.length", "n == grid[i].length", "1 <= m, n <= 300", "grid[i][j] is '0' or '1'."]$qa79b4c93$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'number-of-islands';

update problems set
  content = jsonb_build_object(
    'statement', $q3926e59b$["Given the head of a singly linked list, reverse the list, and return the reversed list.", "Follow up: A linked list can be reversed either iteratively or recursively. Could you implement both?"]$q3926e59b$::jsonb,
    'examples', $qdeae5d1a$[{"input": "head = [1,2,3,4,5]", "output": "[5,4,3,2,1]"}, {"input": "head = [1,2]", "output": "[2,1]"}, {"input": "head = []", "output": "[]"}]$qdeae5d1a$::jsonb,
    'constraints', $qb93daeeb$["The number of nodes in the list is the range [0, 5000].", "-5000 <= Node.val <= 5000"]$qb93daeeb$::jsonb
  ),
  difficulty = 'easy',
  updated_at = now()
where slug = 'reverse-linked-list';

update problems set
  content = jsonb_build_object(
    'statement', $q1acb7e50$["There are a total of numCourses courses you have to take, labeled from 0 to numCourses - 1. You are given an array prerequisites where prerequisites[i] = [a_i, b_i] indicates that you must take course b_i first if you want to take course a_i.", "- For example, the pair [0, 1], indicates that to take course 0 you have to first take course 1.", "Return true if you can finish all courses. Otherwise, return false."]$q1acb7e50$::jsonb,
    'examples', $q506afd1b$[{"input": "numCourses = 2, prerequisites = [[1,0]]", "output": "true", "explanation": "There are a total of 2 courses to take.\nTo take course 1 you should have finished course 0. So it is possible."}, {"input": "numCourses = 2, prerequisites = [[1,0],[0,1]]", "output": "false", "explanation": "There are a total of 2 courses to take.\nTo take course 1 you should have finished course 0, and to take course 0 you should also have finished course 1. So it is impossible."}]$q506afd1b$::jsonb,
    'constraints', $q5151ed70$["1 <= numCourses <= 2000", "0 <= prerequisites.length <= 5000", "prerequisites[i].length == 2", "0 <= a_i, b_i < numCourses", "All the pairs prerequisites[i] are unique."]$q5151ed70$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'course-schedule';

update problems set
  content = jsonb_build_object(
    'statement', $q8576a10d$["A trie (pronounced as \"try\") or prefix tree is a tree data structure used to efficiently store and retrieve keys in a dataset of strings. There are various applications of this data structure, such as autocomplete and spellchecker.", "Implement the Trie class:", "- Trie() Initializes the trie object.", "- void insert(String word) Inserts the string word into the trie.", "- boolean search(String word) Returns true if the string word is in the trie (i.e., was inserted before), and false otherwise.", "- boolean startsWith(String prefix) Returns true if there is a previously inserted string word that has the prefix prefix, and false otherwise."]$q8576a10d$::jsonb,
    'examples', $q042083ef$[{"input": "[\"Trie\", \"insert\", \"search\", \"search\", \"startsWith\", \"insert\", \"search\"]\n[[], [\"apple\"], [\"apple\"], [\"app\"], [\"app\"], [\"app\"], [\"app\"]]", "output": "[null, null, true, false, true, null, true]", "explanation": "Trie trie = new Trie();\ntrie.insert(\"apple\");\ntrie.search(\"apple\"); // return True\ntrie.search(\"app\"); // return False\ntrie.startsWith(\"app\"); // return True\ntrie.insert(\"app\");\ntrie.search(\"app\"); // return True"}]$q042083ef$::jsonb,
    'constraints', $q1eb10b88$["1 <= word.length, prefix.length <= 2000", "word and prefix consist only of lowercase English letters.", "At most 3 * 10^4 calls in total will be made to insert, search, and startsWith."]$q1eb10b88$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'implement-trie-prefix-tree';

update problems set
  content = jsonb_build_object(
    'statement', $q5b194a7c$["Given an integer array nums and an integer k, return the k^th largest element in the array.", "Note that it is the k^th largest element in the sorted order, not the k^th distinct element.", "Can you solve it without sorting?"]$q5b194a7c$::jsonb,
    'examples', $q62bb023a$[{"input": "nums = [3,2,1,5,6,4], k = 2", "output": "5"}, {"input": "nums = [3,2,3,1,2,4,5,5,6], k = 4", "output": "4"}]$q62bb023a$::jsonb,
    'constraints', $q80bb11cf$["1 <= k <= nums.length <= 10^5", "-10^4 <= nums[i] <= 10^4"]$q80bb11cf$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'kth-largest-element-in-an-array';

update problems set
  content = jsonb_build_object(
    'statement', $q0942fc2c$["Given an encoded string, return its decoded string.", "The encoding rule is: k[encoded_string], where the encoded_string inside the square brackets is being repeated exactly k times. Note that k is guaranteed to be a positive integer.", "You may assume that the input string is always valid; there are no extra white spaces, square brackets are well-formed, etc. Furthermore, you may assume that the original data does not contain any digits and that digits are only for those repeat numbers, k. For example, there will not be input like 3a or 2[4].", "The test cases are generated so that the length of the output will never exceed 10^5."]$q0942fc2c$::jsonb,
    'examples', $q20fc26f2$[{"input": "s = \"3[a]2[bc]\"", "output": "\"aaabcbc\""}, {"input": "s = \"3[a2[c]]\"", "output": "\"accaccacc\""}, {"input": "s = \"2[abc]3[cd]ef\"", "output": "\"abcabccdcdcdef\""}]$q20fc26f2$::jsonb,
    'constraints', $qa6f52b51$["1 <= s.length <= 30", "s consists of lowercase English letters, digits, and square brackets '[]'.", "s is guaranteed to be a valid input.", "All the integers in s are in the range [1, 300]."]$qa6f52b51$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'decode-string';

update problems set
  content = jsonb_build_object(
    'statement', $qb52556aa$["The Fibonacci numbers, commonly denoted F(n) form a sequence, called the Fibonacci sequence, such that each number is the sum of the two preceding ones, starting from 0 and 1. That is,", "Given n, calculate F(n)."]$qb52556aa$::jsonb,
    'examples', $q5a027e7b$[{"input": "n = 2", "output": "1", "explanation": "F(2) = F(1) + F(0) = 1 + 0 = 1."}, {"input": "n = 3", "output": "2", "explanation": "F(3) = F(2) + F(1) = 1 + 1 = 2."}, {"input": "n = 4", "output": "3", "explanation": "F(4) = F(3) + F(2) = 2 + 1 = 3."}]$q5a027e7b$::jsonb,
    'constraints', $qfdd05528$["0 <= n <= 30"]$qfdd05528$::jsonb
  ),
  difficulty = 'easy',
  updated_at = now()
where slug = 'fibonacci-number';

update problems set
  content = jsonb_build_object(
    'statement', $q7ee82ca7$["In this problem, a tree is an undirected graph that is connected and has no cycles.", "You are given a graph that started as a tree with n nodes labeled from 1 to n, with one additional edge added. The added edge has two different vertices chosen from 1 to n, and was not an edge that already existed. The graph is represented as an array edges of length n where edges[i] = [a_i, b_i] indicates that there is an edge between nodes a_i and b_i in the graph.", "Return an edge that can be removed so that the resulting graph is a tree of n nodes. If there are multiple answers, return the answer that occurs last in the input."]$q7ee82ca7$::jsonb,
    'examples', $q1c896893$[{"input": "edges = [[1,2],[1,3],[2,3]]", "output": "[2,3]"}, {"input": "edges = [[1,2],[2,3],[3,4],[1,4],[1,5]]", "output": "[1,4]"}]$q1c896893$::jsonb,
    'constraints', $qea7afa9a$["n == edges.length", "3 <= n <= 1000", "edges[i].length == 2", "1 <= a_i < b_i <= edges.length", "a_i != b_i", "There are no repeated edges.", "The given graph is connected."]$qea7afa9a$::jsonb
  ),
  difficulty = 'medium',
  editorial = $q8b1fa685$## Solution

---

### Overview

We are given a graph consisting of $N$ nodes and $N − 1$ edges, which means the graph initially forms a tree. A tree is a special type of graph that is connected (there is a path between any two nodes) and acyclic (it does not contain any cycles). However, a new edge is added to the tree, connecting two nodes that are already part of the graph. This new edge creates a cycle because there are now two distinct paths between some pairs of nodes. As a result, the graph is no longer a tree but a single-cycle graph.

Our goal is to identify the edge that, if removed, will restore the graph to its original state as a tree. Since the tree must be connected and acyclic, removing any edge from the cycle will break the cycle and turn the graph into a tree. However, if there are multiple edges that can be removed to achieve this, we are required to return the edge that appears last in the given list of edges.

---

### Approach 1: Depth-First Search - Brute Force

#### Intuition

The key idea is that we can safely discard an edge if it connects two nodes that are already part of the same connected component. In simple terms, this means that if there's already a path between the two nodes (even without the current edge), adding this edge would create a cycle, making it redundant.

To check if a path exists between two nodes, we can use graph traversal techniques such as Depth-First Search (DFS) or Breadth-First Search (BFS). In this approach, we will use DFS to verify whether the two nodes of each edge are already connected. If you're unfamiliar with DFS, you can explore this helpful [DFS guide](https://leetcode.com/explore/featured/card/graph/).

Now, as we go through the edges, we examine each one. For every edge, we use DFS to determine if the two nodes it connects are already part of the same connected component. If a path already exists, that means the nodes are connected, and we can safely discard the edge because it would create a cycle. If there’s no existing path, we know that the edge is essential for connecting the nodes, so we add it to our graph.

One important thing to remember is that we process the edges in the order they appear in the input list. This ensures that if multiple redundant edges are present, the last one we process will be the one that forms the cycle.

#### Algorithm

1. Define the function `isConnected` that takes the source node `src`, target node `target`, boolean array `visited`, and the adjacency list `adjList`. This returns true if there's a path between `src` and `target` with the edges in the list `adjList` using DFS:
    - Mark the current node `src` as visited.
    - Initialize the variable `isFound` to `false`, this is going to denote the answer.
    - Recursively traverse to the unvisited adjacent nodes and check if the `target` node is found.
    - Return `isFound` in the end.
2. Iterate over the list `edges` from left to and right and for each `edge`:
    - Initialize an empty array `visited` with all indices as `false`.
    - Call the method `isConnected` and if it returns `true` return `edge`
    - Otherwise, add the edge to the adjacency list `adjList`.
3. If the input is valid, this part of the code should be unreachable. Return an empty list `{}` in such cases.

#### Implementation

```cpp [pg1-C++]
class Solution {
private:
    // Performs DFS and returns true if there's a path between src and target.
    bool isConnected(int src, int target, vector<bool>& visited,
                     vector<int> adjList[]) {
        visited[src] = true;

        if (src == target) {
            return true;
        }

        int isFound = false;
        for (int adj : adjList[src]) {
            if (!visited[adj]) {
                isFound = isFound || isConnected(adj, target, visited, adjList);
            }
        }

        return isFound;
    }

public:
    vector<int> findRedundantConnection(vector<vector<int>>& edges) {
        int N = edges.size();

        vector<int> adjList[N];
        for (auto edge : edges) {
            vector<bool> visited(N, false);

            // If DFS returns true, we will return the edge.
            if (isConnected(edge[0] - 1, edge[1] - 1, visited, adjList)) {
                return edge;
            }

            adjList[edge[0] - 1].push_back(edge[1] - 1);
            adjList[edge[1] - 1].push_back(edge[0] - 1);
        }

        return {};
    }
};
```
```java [pg1-Java]
class Solution {

    // Performs DFS and returns true if there's a path between src and target.
    private boolean isConnected(
        int src,
        int target,
        boolean[] visited,
        List<Integer>[] adjList
    ) {
        visited[src] = true;

        if (src == target) {
            return true;
        }

        boolean isFound = false;
        for (int adj : adjList[src]) {
            if (!visited[adj]) {
                isFound = isFound || isConnected(adj, target, visited, adjList);
            }
        }

        return isFound;
    }

    public int[] findRedundantConnection(int[][] edges) {
        int N = edges.length;

        List<Integer>[] adjList = new ArrayList[N];
        for (int i = 0; i < N; i++) {
            adjList[i] = new ArrayList<>();
        }

        for (int[] edge : edges) {
            boolean[] visited = new boolean[N];

            // If DFS returns true, we will return the edge.
            if (isConnected(edge[0] - 1, edge[1] - 1, visited, adjList)) {
                return new int[] { edge[0], edge[1] };
            }

            adjList[edge[0] - 1].add(edge[1] - 1);
            adjList[edge[1] - 1].add(edge[0] - 1);
        }

        return new int[] {};
    }
}
```
```python3 [pg1-Python3]
class Solution:
    # Performs DFS and returns True if there's a path between src and target.
    def _is_connected(self, src, target, visited, adj_list):
        visited[src] = True

        if src == target:
            return True

        is_found = False
        for adj in adj_list[src]:
            if not visited[adj]:
                is_found = is_found or self._is_connected(
                    adj, target, visited, adj_list
                )

        return is_found

    def findRedundantConnection(self, edges):
        N = len(edges)

        adj_list = [[] for _ in range(N)]

        for edge in edges:
            visited = [False] * N

            # If DFS returns True, we will return the edge.
            if self._is_connected(edge[0] - 1, edge[1] - 1, visited, adj_list):
                return edge

            adj_list[edge[0] - 1].append(edge[1] - 1)
            adj_list[edge[1] - 1].append(edge[0] - 1)

        return []
```

#### Complexity Analysis

Here, $N$ is the number of nodes and edges in the given graph.

- Time complexity: $O(N^2)$.

    Iterating over each of the $N$ edges and performing a DFS to check if the nodes are already connected would result in $N \times N$ operations. The time complexity of a DFS is $O(V+E)$, where $V$ is the number of vertices and $E$ is the number of edges. In this problem, both $V$ and $E$ are equal to $N$. Therefore, the total time complexity is $O(N^2)$.

- Space complexity: $O(N)$

    The adjacency list `adjList` will store $N$ edges, and the size of the `visited` array is $N$. Additionally, space is required for the active stack calls in the DFS, which can be as large as one per node. Therefore, the total space complexity is $O(N)$.

---

### Approach 2: Depth-First Search - Single Traversal

#### Intuition

We cannot remove just any edge from the graph, as doing so might disconnect the graph. The edge we remove must be part of the cycle. If we can identify the edges or nodes involved in the cycle, we can choose to remove the edge that appears last in the input edge list.

To detect the cycle in the graph, we need to identify at least one node that belongs to it. This can be accomplished using DFS while keeping track of the parent of each node, where the parent represents the node from which we reached the current node. If we encounter a node that has already been visited and the node we are coming from is different from its parent, we can conclude that the node is part of the cycle.

Once we identify a node in the cycle, we can backtrack through the parent array to find all the other nodes that are part of the cycle, until we return to the starting node. We will mark all these cycle nodes in an unordered map. Then, we iterate over the edges in reverse order, and if both nodes of an edge are marked in the map, we can discard this edge as it forms the cycle. Finally, we can return this redundant edge.

![fig](../Figures/684/684A.png)

#### Algorithm

1. Initialize Variables:

    - Set `cycleStart` to `-1` to mark the start of the cycle.
    - Create a `visited` array to keep track of visited nodes.
    - Create a `parent` array to store the parent of each node in the DFS traversal.
    - Initialize an adjacency list `adjList` to represent the graph.

2. Build the Graph:

    - Loop through each edge in the input `edges` list.
    - For each edge `[u, v]`, add `v` to `adjList[u]` and `u` to `adjList[v]` to make the graph undirected.

3. Start a DFS from node `0` (or any node, as the graph is connected).

    - In the DFS function:
        - Mark the current node as visited.
        - For each adjacent node, check if it's visited:
            - If not visited, recursively call DFS on the adjacent node, and update its parent.
            - If the node is visited and its parent is different from the previous one, mark it as `cycleStart` to identify the cycle.

4. Track Cycle Nodes:

    - Using the `parent` array, backtrack from `cycleStart` to collect all nodes in the cycle.
    - Store these nodes in the `cycleNodes` map for quick lookup.

5. Identify the Redundant Edge:

    - Iterate through the edges in reverse order.
    - For each edge, check if both nodes of the edge are in the `cycleNodes` map:
        - If both nodes are in the cycle, return this edge as the redundant connection.

#### Implementation

```cpp [pg2-C++]
class Solution {
private:
    int cycleStart = -1;

    // Peform the DFS and store a node in the cycle as cycleStart.
    void DFS(int src, vector<bool> &visited, vector<int> adjList[],
             vector<int> &parent) {
        visited[src] = true;

        for (int adj : adjList[src]) {
            if (!visited[adj]) {
                parent[adj] = src;
                DFS(adj, visited, adjList, parent);
                // If the node is visited and the parent is different then the
                // node is part of the cycle.
            } else if (adj != parent[src] && cycleStart == -1) {
                cycleStart = adj;
                parent[adj] = src;
            }
        }
    }

public:
    vector<int> findRedundantConnection(vector<vector<int>> &edges) {
        int N = edges.size();

        vector<bool> visited(N, false);
        vector<int> parent(N, -1);

        vector<int> adjList[N];
        for (auto edge : edges) {
            adjList[edge[0] - 1].push_back(edge[1] - 1);
            adjList[edge[1] - 1].push_back(edge[0] - 1);
        }

        DFS(0, visited, adjList, parent);

        unordered_map<int, int> cycleNodes;
        int node = cycleStart;
        // Start from the cycleStart node and backtrack to get all the nodes in
        // the cycle. Mark them all in the map.
        do {
            cycleNodes[node] = 1;
            node = parent[node];
        } while (node != cycleStart);

        // If both nodes of the edge were marked as cycle nodes then this edge
        // can be removed.
        for (int i = edges.size() - 1; i >= 0; i--) {
            if (cycleNodes[edges[i][0] - 1] && cycleNodes[edges[i][1] - 1]) {
                return edges[i];
            }
        }

        return {};
    }
};
```
```java [pg2-Java]
class Solution {

    int cycleStart = -1;

    // Perform the DFS and store a node in the cycle as cycleStart.
    private void DFS(
        int src,
        boolean[] visited,
        List<Integer>[] adjList,
        int[] parent
    ) {
        visited[src] = true;

        for (int adj : adjList[src]) {
            if (!visited[adj]) {
                parent[adj] = src;
                DFS(adj, visited, adjList, parent);
                // If the node is visited and the parent is different then the
                // node is part of the cycle.
            } else if (adj != parent[src] && cycleStart == -1) {
                cycleStart = adj;
                parent[adj] = src;
            }
        }
    }

    public int[] findRedundantConnection(int[][] edges) {
        int N = edges.length;

        boolean[] visited = new boolean[N];
        int[] parent = new int[N];
        Arrays.fill(parent, -1);

        List<Integer>[] adjList = new ArrayList[N];
        for (int i = 0; i < N; i++) {
            adjList[i] = new ArrayList<>();
        }

        for (int[] edge : edges) {
            adjList[edge[0] - 1].add(edge[1] - 1);
            adjList[edge[1] - 1].add(edge[0] - 1);
        }

        DFS(0, visited, adjList, parent);

        Map<Integer, Integer> cycleNodes = new HashMap<>();
        int node = cycleStart;
        // Start from the cycleStart node and backtrack to get all the nodes in
        // the cycle. Mark them all in the map.
        do {
            cycleNodes.put(node, 1);
            node = parent[node];
        } while (node != cycleStart);

        // If both nodes of the edge were marked as cycle nodes then this edge
        // can be removed.
        for (int i = edges.length - 1; i >= 0; i--) {
            if (
                cycleNodes.containsKey(edges[i][0] - 1) &&
                cycleNodes.containsKey(edges[i][1] - 1)
            ) {
                return edges[i];
            }
        }

        return new int[] {}; // This line should theoretically never be reached
    }
}
```
```python3 [pg2-Python3]
class Solution:
    cycle_start = -1

    # Perform the DFS and store a node in the cycle as cycleStart.
    def _DFS(self, src, visited, adj_list, parent):
        visited[src] = True

        for adj in adj_list[src]:
            if not visited[adj]:
                parent[adj] = src
                self._DFS(adj, visited, adj_list, parent)
                # If the node is visited and the parent is different then the
                # node is part of the cycle.
            elif adj != parent[src] and self.cycle_start == -1:
                self.cycle_start = adj
                parent[adj] = src

    def findRedundantConnection(self, edges):
        N = len(edges)

        visited = [False] * N
        parent = [-1] * N

        adj_list = [[] for _ in range(N)]
        for edge in edges:
            adj_list[edge[0] - 1].append(edge[1] - 1)
            adj_list[edge[1] - 1].append(edge[0] - 1)

        self._DFS(0, visited, adj_list, parent)

        cycle_nodes = {}
        node = self.cycle_start
        # Start from the cycleStart node and backtrack to get all the nodes in
        # the cycle. Mark them all in the map.
        while True:
            cycle_nodes[node] = 1
            node = parent[node]
            if node == self.cycle_start:
                break

        # If both nodes of the edge were marked as cycle nodes then this edge
        # can be removed.
        for i in range(len(edges) - 1, -1, -1):
            if (edges[i][0] - 1) in cycle_nodes and (
                edges[i][1] - 1
            ) in cycle_nodes:
                return edges[i]

        return []  # This line should theoretically never be reached
```

#### Complexity Analysis

Here, $N$ is the number of nodes and edges in the given graph.

- Time complexity: $O(N)$.

    We perform the DFS starting from node `0` only once, which has a time complexity of $O(N)$. Then, we iterate over the cycle nodes using the `parent` array, with a maximum of $N$ iterations if all nodes are part of the cycle. Finally, we iterate over all edges and check the map in $O(1)$ time for each edge. Therefore, the total time complexity is $O(N)$.

- Space complexity: $O(N)$

    The adjacency list `adjList` will store $N$ edges, and the size of the visited array is $N$. Additionally, space is required for the active stack calls during DFS, which can be as large as one per node. The map `cycleNodes` can contain at most $N$ entries. Therefore, the total space complexity is $O(N)$.

---

### Approach 3: Disjoint Set Union (DSU)

#### Intuition

We’re still working with the same core idea as in the first approach: an edge can be discarded if the nodes it connects are already part of the same component. In the previous approach, we used DFS to check if a path existed between the nodes. However, there's an alternative and more efficient way to do this using a data structure called Disjoint Set Union (DSU).

> If you are not familiar with DSU, please go through our [Explore Card](https://leetcode.com/explore/learn/card/graph/618/disjoint-set/). We will not talk about implementation details here and assume you are already familiar with the interface of DSU.

The idea behind DSU is that each node is in its own a separate set. As we go through the edges, we perform a union operation that merges the sets of the two connected nodes. This helps us track which nodes are in the same component. If, during this process, we encounter an edge where the two nodes are already in the same component (i.e., they share the same representative), we know that adding this edge would create a cycle, so it’s redundant and can be safely discarded.

The great thing about DSU is that it can check whether two nodes are in the same component in nearly constant time, specifically in $O(α(N))$, where $α(N)$ is the inverse Ackermann function (which grows extremely slowly). This makes DSU much faster than DFS for this type of problems.

In this approach, we treat each node as its own component at the start. As we process each edge, we perform the union operation to merge the components of the two nodes connected by the edge. If the nodes are in different components, we unite them and update their representatives. If the nodes are already in the same component, we’ve found a redundant edge and return it as the result.

#### Algorithm

1. Define DSU (Disjoint Set Union):

    - Initialize two arrays:
        - `size[]` to store the size of each component (starts with 1 for each node).
        - `representative[]` to track the representative (or root) of each component (initially, each node is its own representative).
        - Find Operation (`find`):
            - For each node, find its ultimate representative (root of the component).
            - Path Compression: During the recursive search, update the representative of each visited node to directly point to the root, speeding up future lookups.
        - Union Operation (`doUnion`):
            - Check if the two nodes belong to the same component:
            - If they already share the same representative, they are part of the same component, so adding this edge would form a cycle. Return `false`.
            - If the nodes belong to different components, union them:
            - Attach the smaller component to the larger one (union by size), ensuring the tree remains balanced to minimize depth.

2. Iterate Through Edges:

    - Process each edge in the list of edges:
        - Convert the 1-based indices from the input to 0-based for array indexing.
        - Use `doUnion` to attempt connecting the nodes of the edge.
        - If `doUnion` returns `false`, it means adding this edge would form a cycle, so return the current edge as the redundant edge.

3. If the input is valid, this part of the code should be unreachable. Return an empty list `{}` in such cases.

#### Implementation

```cpp [pg3-C++]
class Solution {
    class DSU {
    private:
        int N;
        vector<int> size;
        vector<int> representative;

    public:
        // Initialize DSU class, size of each component will be one and each
        // node will be representative of it's own.
        DSU(int N) {
            this->N = N;

            for (int node = 0; node < N; node++) {
                size.push_back(1);
                representative.push_back(node);
            }
        }

        // Returns the ultimate representative of the node.
        int find(int node) {
            if (representative[node] == node) {
                return node;
            }

            return representative[node] = find(representative[node]);
        }

        // Returns true if nodeOne and nodeTwo belong to different component and
        // update the representatives accordingly, otherwise returns false.
        bool doUnion(int nodeOne, int nodeTwo) {
            nodeOne = find(nodeOne);
            nodeTwo = find(nodeTwo);

            if (nodeOne == nodeTwo) {
                return 0;
            } else {
                if (size[nodeOne] > size[nodeTwo]) {
                    representative[nodeTwo] = nodeOne;
                    size[nodeOne] += size[nodeTwo];
                } else {
                    representative[nodeOne] = nodeTwo;
                    size[nodeTwo] += size[nodeOne];
                }
                return 1;
            }
        }
    };

public:
    vector<int> findRedundantConnection(vector<vector<int>>& edges) {
        int N = edges.size();

        DSU dsu(N);
        for (auto edge : edges) {
            // If union returns false, we know the nodes are already connected
            // and hence we can return this edge.
            if (!dsu.doUnion(edge[0] - 1, edge[1] - 1)) {
                return edge;
            }
        }

        return {};
    }
};
```
```java [pg3-Java]
class Solution {

    class DSU {

        private int N;
        private int[] size;
        private int[] representative;

        // Initialize DSU class, size of each component will be one and each node
        // will be representative of it's own.
        public DSU(int N) {
            this.N = N;
            size = new int[N];
            representative = new int[N];

            for (int node = 0; node < N; node++) {
                size[node] = 1;
                representative[node] = node;
            }
        }

        // Returns the ultimate representative of the node.
        public int find(int node) {
            if (representative[node] == node) {
                return node;
            }

            return representative[node] = find(representative[node]);
        }

        // Returns true if node nodeOne and nodeTwo belong to different component and update the
        // representatives accordingly, otherwise returns false.
        public boolean doUnion(int nodeOne, int nodeTwo) {
            nodeOne = find(nodeOne);
            nodeTwo = find(nodeTwo);

            if (nodeOne == nodeTwo) {
                return false;
            } else {
                if (size[nodeOne] > size[nodeTwo]) {
                    representative[nodeTwo] = nodeOne;
                    size[nodeOne] += size[nodeTwo];
                } else {
                    representative[nodeOne] = nodeTwo;
                    size[nodeTwo] += size[nodeOne];
                }
                return true;
            }
        }
    }

    public int[] findRedundantConnection(int[][] edges) {
        int N = edges.length;

        DSU dsu = new DSU(N);
        for (int[] edge : edges) {
            // If union returns false, we know the nodes are already connected
            // and hence we can return this edge.
            if (!dsu.doUnion(edge[0] - 1, edge[1] - 1)) {
                return edge;
            }
        }

        return new int[] {}; // This line should theoretically never be reached
    }
}
```
```python3 [pg3-Python3]
class DSU:
    def __init__(self, N):
        # Initialize DSU class, size of each component will be one and each node
        # will be representative of its own.
        self.N = N
        self.size = [1] * N
        self.representative = list(range(N))

    def _find(self, node):
        # Returns the ultimate representative of the node.
        if self.representative[node] == node:
            return node
        self.representative[node] = self._find(self.representative[node])
        return self.representative[node]

    def _do_union(self, nodeOne, nodeTwo):
        # Returns true if node nodeOne and nodeTwo belong to different component and update the
        # representatives accordingly, otherwise returns false.
        nodeOne = self._find(nodeOne)
        nodeTwo = self._find(nodeTwo)

        if nodeOne == nodeTwo:
            return False
        else:
            if self.size[nodeOne] > self.size[nodeTwo]:
                self.representative[nodeTwo] = nodeOne
                self.size[nodeOne] += self.size[nodeTwo]
            else:
                self.representative[nodeOne] = nodeTwo
                self.size[nodeTwo] += self.size[nodeOne]
            return True


class Solution:
    def findRedundantConnection(self, edges):
        N = len(edges)

        dsu = DSU(N)
        for edge in edges:
            # If union returns false, we know the nodes are already connected
            # and hence we can return this edge.
            if not dsu._do_union(edge[0] - 1, edge[1] - 1):
                return edge

        return []
```

#### Complexity Analysis

Here, $N$ is the number of nodes and edges in the given graph.

- Time complexity: $O(N \cdot \alpha(N))$

    We iterate over all edges, and for each edge, we invoke the `doUnion` function, which has a time complexity of $O(\alpha(N))$, given that both union by size and path compression are employed. Consequently, the overall time complexity of the algorithm is $O(N \cdot \alpha(N))$. It is important to note that $\alpha(N)$ represents the inverse Ackermann function, which grows so slowly that it is often considered asymptotically constant, or $O(1)$.

- Space complexity: $O(N)$

    The list `representative`, used to store the representatives, and the list `size`, used to store the size of each component, will each contain $N$ entries. Therefore, the total space complexity is $O(N)$.

---$q8b1fa685$,
  updated_at = now()
where slug = 'redundant-connection';

update problems set
  content = jsonb_build_object(
    'statement', $q57a62104$["You are given the root of a binary search tree (BST) and an integer val.", "Find the node in the BST that the node's value equals val and return the subtree rooted with that node. If such a node does not exist, return null."]$q57a62104$::jsonb,
    'examples', $q142b2bfd$[{"input": "root = [4,2,7,1,3], val = 2", "output": "[2,1,3]"}, {"input": "root = [4,2,7,1,3], val = 5", "output": "[]"}]$q142b2bfd$::jsonb,
    'constraints', $qb82161ab$["The number of nodes in the tree is in the range [1, 5000].", "1 <= Node.val <= 10^7", "root is a binary search tree.", "1 <= val <= 10^7"]$qb82161ab$::jsonb
  ),
  difficulty = 'easy',
  updated_at = now()
where slug = 'search-in-a-binary-search-tree';

update problems set
  content = jsonb_build_object(
    'statement', $q1a4693b2$["Given an array of integers temperatures represents the daily temperatures, return an array answer such that answer[i] is the number of days you have to wait after the i^th day to get a warmer temperature. If there is no future day for which this is possible, keep answer[i] == 0 instead."]$q1a4693b2$::jsonb,
    'examples', $q98abe907$[{"input": "temperatures = [73,74,75,71,69,72,76,73]", "output": "[1,1,4,2,1,1,0,0]"}, {"input": "temperatures = [30,40,50,60]", "output": "[1,1,1,0]"}, {"input": "temperatures = [30,60,90]", "output": "[1,1,0]"}]$q98abe907$::jsonb,
    'constraints', $q0bca9cf1$["1 <= temperatures.length <= 10^5", "30 <= temperatures[i] <= 100"]$q0bca9cf1$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'daily-temperatures';

update problems set
  content = jsonb_build_object(
    'statement', $q57dea6d3$["There is a group of n people labeled from 0 to n - 1 where each person has a different amount of money and a different level of quietness.", "You are given an array richer where richer[i] = [a_i, b_i] indicates that a_i has more money than b_i and an integer array quiet where quiet[i] is the quietness of the i^th person. All the given data in richer are logically correct (i.e., the data will not lead you to a situation where x is richer than y and y is richer than x at the same time).", "Return an integer array answer where answer[x] = y if y is the least quiet person (that is, the person y with the smallest value of quiet[y]) among all people who definitely have equal to or more money than the person x."]$q57dea6d3$::jsonb,
    'examples', $q025346ed$[{"input": "richer = [[1,0],[2,1],[3,1],[3,7],[4,3],[5,3],[6,3]], quiet = [3,2,5,4,6,1,7,0]", "output": "[5,5,2,5,4,5,6,7]", "explanation": "answer[0] = 5.\nPerson 5 has more money than 3, which has more money than 1, which has more money than 0.\nThe only person who is quieter (has lower quiet[x]) is person 7, but it is not clear if they have more money than person 0.\nanswer[7] = 7.\nAmong all people that definitely have equal to or more money than person 7 (which could be persons 3, 4, 5, 6, or 7), the person who is the quietest (has lower quiet[x]) is person 7.\nThe other answers can be filled out with similar reasoning."}, {"input": "richer = [], quiet = [0]", "output": "[0]"}]$q025346ed$::jsonb,
    'constraints', $q49fdaf3f$["n == quiet.length", "1 <= n <= 500", "0 <= quiet[i] < n", "All the values of quiet are unique.", "0 <= richer.length <= n * (n - 1) / 2", "0 <= a_i, b_i < n", "a_i != b_i", "All the pairs of richer are unique.", "The observations in richer are all logically consistent."]$q49fdaf3f$::jsonb
  ),
  difficulty = 'medium',
  editorial = $qf823a0ce$[TOC]

---
### Approach #1: Cached Depth-First Search [Accepted]

**Intuition**

Consider the directed graph with edge `x -> y` if `y` is richer than `x`.

For each person `x`, we want the quietest person in the subtree at `x`.

**Algorithm**

Construct the graph described above, and say `dfs(person)` is the quietest person in the subtree at `person`.   Notice because the statements are logically consistent, the graph must be a DAG - a directed graph with no cycles.

Now `dfs(person)` is either `person`, or `min(dfs(child) for child in person)`.  That is to say, the quietest person in the subtree is either the `person` itself, or the quietest person in some subtree of a child of `person`.

We can cache values of `dfs(person)` as `answer[person]`, when performing our *post-order traversal* of the graph.  That way, we don't repeat work.  This technique reduces a quadratic time algorithm down to linear time.

```java [pg1-Java]
class Solution {
    ArrayList<Integer>[] graph;
    int[] answer;
    int[] quiet;

    public int[] loudAndRich(int[][] richer, int[] quiet) {
        int N = quiet.length;
        graph = new ArrayList[N];
        answer = new int[N];
        this.quiet = quiet;

        for (int node = 0; node < N; ++node)
            graph[node] = new ArrayList<Integer>();

        for (int[] edge: richer)
            graph[edge[1]].add(edge[0]);

        Arrays.fill(answer, -1);

        for (int node = 0; node < N; ++node)
            dfs(node);
        return answer;
    }

    public int dfs(int node) {
        if (answer[node] == -1) {
            answer[node] = node;
            for (int child: graph[node]) {
                int cand = dfs(child);
                if (quiet[cand] < quiet[answer[node]])
                    answer[node] = cand;
            }
        }
        return answer[node];
    }
}
```
```python [pg1-Python]
class Solution(object):
    def loudAndRich(self, richer, quiet):
        N = len(quiet)
        graph = [[] for _ in xrange(N)]
        for u, v in richer:
            graph[v].append(u)

        answer = [None] * N
        def dfs(node):
            #Want least quiet person in this subtree
            if answer[node] is None:
                answer[node] = node
                for child in graph[node]:
                    cand = dfs(child)
                    if quiet[cand] < quiet[answer[node]]:
                        answer[node] = cand
            return answer[node]

        return map(dfs, range(N))
```

**Complexity Analysis**

* Time Complexity: $$\mathcal{O}(N^2)$$, where $$N$$ is the number of people.
We are iterating here over array `richer`. It could contain up to 
$$1 + ... + N - 1 = N(N - 1) / 2$$ elements, for example, in the situation 
when each new person is richer than the previous one.  

* Space Complexity: $$\mathcal{O}(N^2)$$, to keep the graph with $$N^2$$ edges.$qf823a0ce$,
  updated_at = now()
where slug = 'loud-and-rich';

update problems set
  content = jsonb_build_object(
    'statement', $q96beb2eb$["Given an array of integers nums, sort the array in ascending order and return it.", "You must solve the problem without using any built-in functions in O(nlog(n)) time complexity and with the smallest space complexity possible."]$q96beb2eb$::jsonb,
    'examples', $qc09815aa$[{"input": "nums = [5,2,3,1]", "output": "[1,2,3,5]", "explanation": "After sorting the array, the positions of some numbers are not changed (for example, 2 and 3), while the positions of other numbers are changed (for example, 1 and 5)."}, {"input": "nums = [5,1,1,2,0,0]", "output": "[0,0,1,1,2,5]", "explanation": "Note that the values of nums are not necessarily unique."}]$qc09815aa$::jsonb,
    'constraints', $q49d538a4$["1 <= nums.length <= 5 * 10^4", "-5 * 10^4 <= nums[i] <= 5 * 10^4"]$q49d538a4$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'sort-an-array';

update problems set
  content = jsonb_build_object(
    'statement', $q0088f7e4$["You have a RecentCounter class which counts the number of recent requests within a certain time frame.", "Implement the RecentCounter class:", "- RecentCounter() Initializes the counter with zero recent requests.", "- int ping(int t) Adds a new request at time t, where t represents some time in milliseconds, and returns the number of requests that have happened in the inclusive range [t - 3000, t], that is, the new request plus every earlier request that is no more than 3000 milliseconds older.", "It is guaranteed that every call to ping uses a strictly larger value of t than the previous call."]$q0088f7e4$::jsonb,
    'examples', $q893e7622$[{"input": "[\"RecentCounter\", \"ping\", \"ping\", \"ping\", \"ping\"]\n[[], [1], [100], [3001], [3002]]", "output": "[null, 1, 2, 3, 3]", "explanation": "RecentCounter recentCounter = new RecentCounter();\nrecentCounter.ping(1); // requests = [1], range is [-2999,1], return 1\nrecentCounter.ping(100); // requests = [1, 100], range is [-2900,100], return 2\nrecentCounter.ping(3001); // requests = [1, 100, 3001], range is [1,3001], return 3\nrecentCounter.ping(3002); // requests = [1, 100, 3001, 3002], range is [2,3002], return 3"}]$q893e7622$::jsonb,
    'constraints', $qf20fbf06$["1 <= t <= 10^9", "Each test case will call ping with strictly increasing values of t.", "At most 10^4 calls will be made to ping."]$qf20fbf06$::jsonb
  ),
  difficulty = 'easy',
  updated_at = now()
where slug = 'number-of-recent-calls';

update problems set
  content = jsonb_build_object(
    'statement', $q2e2c257a$["You are given an m x n grid where each cell can have one of three values:", "- 0 representing an empty cell,", "- 1 representing a fresh orange, or", "- 2 representing a rotten orange.", "Every minute, any fresh orange that is 4-directionally adjacent to a rotten orange becomes rotten.", "Return the minimum number of minutes that must elapse until no cell has a fresh orange. If this is impossible, return -1."]$q2e2c257a$::jsonb,
    'examples', $q8e9d76b3$[{"input": "grid = [[2,1,1],[1,1,0],[0,1,1]]", "output": "4"}, {"input": "grid = [[2,1,1],[0,1,1],[1,0,1]]", "output": "-1", "explanation": "The orange in the bottom left corner (row 2, column 0) is never rotten, because rotting only happens 4-directionally."}, {"input": "grid = [[0,2]]", "output": "0", "explanation": "Since there are already no fresh oranges at minute 0, the answer is just 0."}]$q8e9d76b3$::jsonb,
    'constraints', $qcc11e3a1$["m == grid.length", "n == grid[i].length", "1 <= m, n <= 10", "grid[i][j] is 0, 1, or 2."]$qcc11e3a1$::jsonb
  ),
  difficulty = 'medium',
  updated_at = now()
where slug = 'rotting-oranges';
