-- The three problems the first pages read.
-- Idempotent: running it twice changes nothing.

insert into public.problems (leetcode_number, slug, title, difficulty, content, editorial, leetcode_url, published)
values
  (
    1,
    'two-sum',
    'Two Sum',
    'easy',
    $json${
      "statement": [
        "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
        "You may assume that each input would have exactly one solution, and you may not use the same element twice.",
        "You can return the answer in any order."
      ],
      "examples": [
        {"input": "nums = [2,7,11,15], target = 9", "output": "[0,1]", "explanation": "Because nums[0] + nums[1] == 9, we return [0, 1]."},
        {"input": "nums = [3,2,4], target = 6", "output": "[1,2]"},
        {"input": "nums = [3,3], target = 6", "output": "[0,1]"}
      ],
      "constraints": [
        "2 <= nums.length <= 10^4",
        "-10^9 <= nums[i] <= 10^9",
        "-10^9 <= target <= 10^9",
        "Only one valid answer exists."
      ]
    }$json$::jsonb,
    $ed$The brute force answer checks every pair, which is O(n^2) time and O(1) space. The one that matters walks the array once and remembers what it has already seen: for each value, the partner it needs is target - value, so a map from value to index turns the search into a lookup. One pass, O(n) time, O(n) space.$ed$,
    'https://leetcode.com/problems/two-sum/',
    true
  ),
  (
    217,
    'contains-duplicate',
    'Contains Duplicate',
    'easy',
    $json${
      "statement": [
        "Given an integer array nums, return true if any value appears at least twice in the array, and return false if every element is distinct."
      ],
      "examples": [
        {"input": "nums = [1,2,3,1]", "output": "true", "explanation": "The element 1 occurs at the indices 0 and 3."},
        {"input": "nums = [1,2,3,4]", "output": "false", "explanation": "All elements are distinct."},
        {"input": "nums = [1,1,1,3,3,4,3,2,4,2]", "output": "true"}
      ],
      "constraints": [
        "1 <= nums.length <= 10^5",
        "-10^9 <= nums[i] <= 10^9"
      ]
    }$json$::jsonb,
    $ed$Sorting puts equal values next to each other, so one pass after the sort answers it in O(n log n) time and O(1) extra space. A set answers it faster: add each value and stop at the first one already in the set, O(n) time and O(n) space. The set is the one to show, because the work it does is the work the problem is about.$ed$,
    'https://leetcode.com/problems/contains-duplicate/',
    true
  ),
  (
    125,
    'valid-palindrome',
    'Valid Palindrome',
    'easy',
    $json${
      "statement": [
        "A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers.",
        "Given a string s, return true if it is a palindrome, or false otherwise."
      ],
      "examples": [
        {"input": "s = \"A man, a plan, a canal: Panama\"", "output": "true", "explanation": "After cleaning, the string is amanaplanacanalpanama, which reads the same both ways."},
        {"input": "s = \"race a car\"", "output": "false", "explanation": "After cleaning, the string is raceacar, which is not a palindrome."},
        {"input": "s = \" \"", "output": "true", "explanation": "After cleaning, the string is empty, and an empty string reads the same both ways."}
      ],
      "constraints": [
        "1 <= s.length <= 2 * 10^5",
        "s consists only of printable ASCII characters."
      ]
    }$json$::jsonb,
    $ed$Cleaning the string into a new one costs O(n) extra space and hides the part worth teaching. Two pointers do it in place: one at each end, each skipping anything that is not a letter or a digit, compared lowercased. When they meet, every pair matched. O(n) time, O(1) space.$ed$,
    'https://leetcode.com/problems/valid-palindrome/',
    true
  )
on conflict (leetcode_number) do nothing;

insert into public.tags (slug, name)
values
  ('array', 'Array'),
  ('hash-table', 'Hash Table'),
  ('sorting', 'Sorting'),
  ('two-pointers', 'Two Pointers'),
  ('string', 'String')
on conflict (slug) do nothing;

insert into public.problem_tags (problem_id, tag_id)
select p.id, t.id
from public.problems p
join public.tags t on true
where (p.slug, t.slug) in (
  ('two-sum', 'array'),
  ('two-sum', 'hash-table'),
  ('contains-duplicate', 'array'),
  ('contains-duplicate', 'hash-table'),
  ('contains-duplicate', 'sorting'),
  ('valid-palindrome', 'two-pointers'),
  ('valid-palindrome', 'string')
)
on conflict do nothing;
