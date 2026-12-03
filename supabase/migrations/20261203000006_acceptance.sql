-- Acceptance rate per problem, copied from LeetCode's public GraphQL API (question.acRate)
-- on 2026-12-03. Percent of submissions accepted, as LeetCode reports it.

alter table problems add column if not exists acceptance numeric(5,2);

update problems set acceptance = 58.18 where slug = 'two-sum';
update problems set acceptance = 40.19 where slug = 'longest-substring-without-repeating-characters';
update problems set acceptance = 61.1 where slug = 'palindrome-number';
update problems set acceptance = 45.92 where slug = 'search-in-rotated-sorted-array';
update problems set acceptance = 82.51 where slug = 'permutations';
update problems set acceptance = 80.94 where slug = 'rotate-image';
update problems set acceptance = 54.11 where slug = 'maximum-subarray';
update problems set acceptance = 58.37 where slug = 'spiral-matrix';
update problems set acceptance = 41.81 where slug = 'jump-game';
update problems set acceptance = 67.48 where slug = 'unique-paths';
update problems set acceptance = 51.25 where slug = 'largest-rectangle-in-histogram';
update problems set acceptance = 73.81 where slug = 'binary-tree-level-order-traversal';
update problems set acceptance = 56.08 where slug = 'path-sum';
update problems set acceptance = 54.74 where slug = 'valid-palindrome';
update problems set acceptance = 59.18 where slug = 'evaluate-reverse-polish-notation';
update problems set acceptance = 58.92 where slug = 'min-stack';
update problems set acceptance = 66.17 where slug = 'two-sum-ii-input-array-is-sorted';
update problems set acceptance = 77.92 where slug = 'number-of-1-bits';
update problems set acceptance = 65.48 where slug = 'number-of-islands';
update problems set acceptance = 81.24 where slug = 'reverse-linked-list';
update problems set acceptance = 52.59 where slug = 'course-schedule';
update problems set acceptance = 70.31 where slug = 'implement-trie-prefix-tree';
update problems set acceptance = 69.51 where slug = 'kth-largest-element-in-an-array';
update problems set acceptance = 64.87 where slug = 'contains-duplicate';
update problems set acceptance = 63.52 where slug = 'decode-string';
update problems set acceptance = 74.83 where slug = 'fibonacci-number';
update problems set acceptance = 68.5 where slug = 'redundant-connection';
update problems set acceptance = 83.33 where slug = 'search-in-a-binary-search-tree';
update problems set acceptance = 69.36 where slug = 'daily-temperatures';
update problems set acceptance = 64.41 where slug = 'loud-and-rich';
update problems set acceptance = 55.47 where slug = 'sort-an-array';
update problems set acceptance = 79.32 where slug = 'number-of-recent-calls';
update problems set acceptance = 59.74 where slug = 'rotting-oranges';
