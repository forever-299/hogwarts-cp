/*
# Seed learning tracks from the existing problem archive (corrected joins)

1. New data
- `learning_tracks`: 6 topic paths following a real competitive programming curriculum:
  Foundations, Greedy & Math, Binary Search & Two Pointers, Dynamic Programming,
  Trees & Graphs, Bitmasks & Combinatorics.
- `track_problems`: each track gets 4 problems from the seeded archive referenced by
  slug (stable), in teaching order with a short note per step.
2. Security
- No changes; tables already have public-read RLS.
3. Notes
- Safe to re-run: ON CONFLICT DO NOTHING on both seeds.
*/

INSERT INTO learning_tracks (slug, title, description, icon, difficulty, position) VALUES
  ('foundations', 'Foundations', 'Arrays, strings and sorting — the spells every wizard casts first.', 'book-open', 'Beginner', 1),
  ('greedy-math', 'Greedy & Math', 'Learn when a greedy grab is safe and how number theory earns its keep.', 'flask-conical', 'Beginner', 2),
  ('binary-search', 'Binary Search & Two Pointers', 'Halve the search space and never look back — the art of the elegant scan.', 'search', 'Intermediate', 3),
  ('dynamic-programming', 'Dynamic Programming', 'From climbing stairs to coin exchanges: remember your past to ace your future.', 'layers', 'Intermediate', 4),
  ('trees-graphs', 'Trees & Graphs', 'Navigate the whomping willows and mazes of the graph world.', 'network', 'Advanced', 5),
  ('bitmask-combinatorics', 'Bitmasks & Combinatorics', 'Count, combine and compress state into a handful of bits.', 'binary', 'Advanced', 6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO track_problems (track_id, problem_id, position, note)
SELECT t.id, p.id, v.position, v.note
FROM learning_tracks t
JOIN (VALUES
  ('two-sum', 1, 'Your first pairing spell: find two numbers that combine perfectly.'),
  ('reverse-words', 2, 'String manipulation — flip the words, keep the order of letters.'),
  ('sort-numbers', 3, 'Put the debtors in order before you collect.'),
  ('longest-common-prefix', 4, 'Compare character by character — patience wins here.')
) AS v(slug, position, note) ON true
JOIN problems p ON p.slug = v.slug
WHERE t.slug = 'foundations'
ON CONFLICT (track_id, problem_id) DO NOTHING;

INSERT INTO track_problems (track_id, problem_id, position, note)
SELECT t.id, p.id, v.position, v.note
FROM learning_tracks t
JOIN (VALUES
  ('queue-at-school', 1, 'A greedy queue reorder that rewards thinking one step ahead.'),
  ('cf-2277-a', 2, 'Subset selection with a greedy eye on value density.'),
  ('cf-2276-a', 3, 'Pure math dressed as a lunch problem.'),
  ('cf-2278-c', 4, 'Greedy meets physics — weigh your choices literally.')
) AS v(slug, position, note) ON true
JOIN problems p ON p.slug = v.slug
WHERE t.slug = 'greedy-math'
ON CONFLICT (track_id, problem_id) DO NOTHING;

INSERT INTO track_problems (track_id, problem_id, position, note)
SELECT t.id, p.id, v.position, v.note
FROM learning_tracks t
JOIN (VALUES
  ('binary-search-basic', 1, 'The restricted section opens only to those who halve the shelves.'),
  ('cf-2283-a', 2, 'Two pointers gliding along the board.'),
  ('cf-2279-a', 3, 'Reverse, double, and binary search your way out.'),
  ('cf-2275-d', 4, 'Precision alignment — binary search on the answer itself.')
) AS v(slug, position, note) ON true
JOIN problems p ON p.slug = v.slug
WHERE t.slug = 'binary-search'
ON CONFLICT (track_id, problem_id) DO NOTHING;

INSERT INTO track_problems (track_id, problem_id, position, note)
SELECT t.id, p.id, v.position, v.note
FROM learning_tracks t
JOIN (VALUES
  ('climbing-stairs', 1, 'The moving staircases teach the simplest DP recurrence.'),
  ('fibonacci-mod', 2, 'Potions class: the classic recurrence, bottled and moduloed.'),
  ('coin-change', 3, 'Count the ways to pay at Gringotts — unbounded knapsack in disguise.'),
  ('cf-2284-c1', 4, 'Constructive DP for when the table alone is not enough.')
) AS v(slug, position, note) ON true
JOIN problems p ON p.slug = v.slug
WHERE t.slug = 'dynamic-programming'
ON CONFLICT (track_id, problem_id) DO NOTHING;

INSERT INTO track_problems (track_id, problem_id, position, note)
SELECT t.id, p.id, v.position, v.note
FROM learning_tracks t
JOIN (VALUES
  ('tree-diameter', 1, 'Measure the whomping willow from leaf to leaf.'),
  ('dijkstra-shortest', 2, 'The marauder''s map of shortest paths.'),
  ('cf-2277-c', 3, 'DFS with a greedy twist on tree edges.'),
  ('grid-paths', 4, 'The enchanted maze: DP and graphs finally share a corridor.')
) AS v(slug, position, note) ON true
JOIN problems p ON p.slug = v.slug
WHERE t.slug = 'trees-graphs'
ON CONFLICT (track_id, problem_id) DO NOTHING;

INSERT INTO track_problems (track_id, problem_id, position, note)
SELECT t.id, p.id, v.position, v.note
FROM learning_tracks t
JOIN (VALUES
  ('cf-2283-c', 1, 'Big XOR — compress states into bits.'),
  ('cf-2285-b', 2, 'Count diverse strings without losing your combinatorial mind.'),
  ('cf-2285-c', 3, 'Max substitution — combinatorics on data structures.'),
  ('cf-2276-d', 4, 'A caveman''s guide to graph combinatorics.')
) AS v(slug, position, note) ON true
JOIN problems p ON p.slug = v.slug
WHERE t.slug = 'bitmask-combinatorics'
ON CONFLICT (track_id, problem_id) DO NOTHING;
