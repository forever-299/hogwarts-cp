/*
# Seed houses, achievements, and sample problems

1. Data
- houses: Gryffindor, Slytherin, Ravenclaw, Hufflepuff with colors, mottos, emblems.
- achievements: 8 badges based on problems solved.
- problems: 12 sample problems across difficulties and tags, each with full
  description and sample input/output so the judge can run them.
2. Notes
- Idempotent: ON CONFLICT on the natural keys (name, key, slug) does an update,
  so re-running never duplicates rows.
*/

INSERT INTO houses (name, motto, description, color_primary, color_secondary, emblem) VALUES
  ('Gryffindor', 'Where dwell the brave at heart', 'The house of the courageous. Gryffindor coders charge at the hardest problems — the trickier the graph, the deeper the dungeon, the better.', '#7F0909', '#FFC500', 'sword'),
  ('Slytherin', 'Those cunning folk use any means', 'The house of ambition. Slytherin wizards master every optimization trick and race to the top of the leaderboard with ruthless efficiency.', '#0D6217', '#AAAAAA', 'serpent'),
  ('Ravenclaw', 'Wit beyond measure is man''s greatest treasure', 'The house of wisdom. Ravenclaw minds see the elegant proof behind every algorithm and solve problems others have not even understood yet.', '#0E1A40', '#946B2D', 'eagle'),
  ('Hufflepuff', 'Where they are just and loyal', 'The house of dedication. Hufflepuff mages outwork everyone — one steady, correct submission at a time, streak unbroken.', '#EEE117', '#372E29', 'badger')
ON CONFLICT (name) DO UPDATE SET
  motto = EXCLUDED.motto,
  description = EXCLUDED.description,
  color_primary = EXCLUDED.color_primary,
  color_secondary = EXCLUDED.color_secondary,
  emblem = EXCLUDED.emblem;

INSERT INTO achievements (key, name, description, icon, requirement_type, requirement_value) VALUES
  ('first_spell', 'First Spell', 'Solve your very first problem', 'sparkles', 'problems_solved', 1),
  ('apprentice', 'Apprentice Coder', 'Solve 5 problems', 'book-open', 'problems_solved', 5),
  (' Charms Master', 'Charms Master', 'Solve 10 problems', 'wand', 'problems_solved', 10),
  ('order_of_merlin', 'Order of Merlin', 'Solve 25 problems', 'crown', 'problems_solved', 25),
  ('streak_3', 'Potion Streak', 'Solve problems 3 days in a row', 'flame', 'streak', 3),
  ('streak_7', 'A Week of Magic', 'Solve problems 7 days in a row', 'flame', 'streak', 7),
  ('duelist', 'Duelist', 'Win a 1v1 coding battle', 'swords', 'battle_win', 1),
  ('tournament', 'Tournament Champion', 'Score in a contest', 'trophy', 'contest_score', 1)
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon,
  requirement_type = EXCLUDED.requirement_type,
  requirement_value = EXCLUDED.requirement_value;

INSERT INTO problems (slug, title, rating, difficulty, tags, points, description, sample_input, sample_output, source, popularity) VALUES
  ('two-sum', 'Two Sum', 800, 'Easy', ARRAY['arrays', 'hash-table'], 10,
  E'Given an array of integers and a target value, return the indices of the two numbers that add up to the target.\n\nInput format:\nThe first line contains n and target. The second line contains n integers.\n\nOutput format:\nPrint the two indices (0-based), separated by a space.',
  E'4 9\n2 7 11 15',
  '0 1',
  'sample', 100),

  ('reverse-words', 'Reverse Words', 800, 'Easy', ARRAY['strings'], 10,
  E'Given a sentence, print the words in reverse order.\n\nInput format:\nOne line containing a sentence of words separated by spaces.\n\nOutput format:\nThe words in reverse order, separated by single spaces.',
  'the quick brown fox',
  'fox brown quick the',
  'sample', 80),

  ('sort-numbers', 'Sort Numbers', 800, 'Easy', ARRAY['sorting'], 10,
  E'Read n integers and print them in non-decreasing order.\n\nInput format:\nThe first line contains n. The second line contains n integers.\n\nOutput format:\nThe sorted integers, separated by spaces.',
  E'5\n3 1 4 1 5',
  '1 1 3 4 5',
  'sample', 70),

  ('binary-search-basic', 'The Restricted Section', 900, 'Easy', ARRAY['binary-search', 'arrays'], 15,
  E'Find the position of a target value in a sorted array using binary search.\n\nInput format:\nThe first line contains n and target. The second line contains n sorted integers.\n\nOutput format:\nThe 0-based index of target, or -1 if not present.',
  E'6 7\n1 3 5 7 9 11',
  '3',
  'sample', 65),

  ('longest-common-prefix', 'Shared Incantation', 900, 'Easy', ARRAY['strings'], 15,
  E'Given n words, find the longest common prefix they all share.\n\nInput format:\nThe first line contains n. The next n lines each contain one word.\n\nOutput format:\nThe longest common prefix (possibly an empty line).',
  E'3\nflight\nflow\nflower',
  'fl',
  'sample', 60),

  ('fibonacci-mod', 'Potions Class', 1000, 'Medium', ARRAY['dynamic-programming'], 25,
  E'Compute F(n) mod 1000000007 where F(0)=0 and F(1)=1.\n\nInput format:\nOne integer n (0 <= n <= 1000000).\n\nOutput format:\nF(n) mod 1000000007.',
  '10',
  '55',
  'sample', 55),

  ('climbing-stairs', 'Moving Staircases', 900, 'Easy', ARRAY['dynamic-programming'], 15,
  E'The Hogwarts staircases move. You can climb 1 or 2 steps at a time. Count the distinct ways to climb a staircase of n steps.\n\nInput format:\nOne integer n (1 <= n <= 45).\n\nOutput format:\nThe number of distinct ways.',
  '5',
  '8',
  'sample', 50),

  ('queue-at-school', 'Queue at the Great Hall', 1100, 'Medium', ARRAY['greedy', 'strings'], 30,
  E'A queue of students, each B (boy) or G (girl). Every second, a boy standing immediately before a girl swaps places with her. After t seconds, print the queue.\n\nInput format:\nThe first line contains n and t. The second line contains a string of n characters B and G.\n\nOutput format:\nThe queue after t seconds.',
  E'5 1\nBGHGF',
  'GBHGF',
  'sample', 45),

  ('tree-diameter', 'The Whomping Willow', 1300, 'Medium', ARRAY['trees', 'graphs'], 40,
  E'Given a tree with n nodes, find its diameter — the number of edges on the longest path between two nodes.\n\nInput format:\nThe first line contains n. The next n-1 lines each contain two integers u and v describing an edge.\n\nOutput format:\nThe diameter (number of edges).',
  E'4\n1 2\n2 3\n3 4',
  '3',
  'sample', 40),

  ('dijkstra-shortest', 'Marauder''s Shortest Path', 1400, 'Medium', ARRAY['graphs'], 50,
  E'Given a weighted undirected graph, find the shortest path from node 1 to node n using Dijkstra''s algorithm.\n\nInput format:\nThe first line contains n and m. The next m lines each contain u, v and weight w (1 <= w <= 1000000).\n\nOutput format:\nThe shortest distance from 1 to n, or -1 if unreachable.',
  E'4 4\n1 2 1\n2 3 2\n3 4 3\n1 4 10',
  '6',
  'sample', 35),

  ('coin-change', 'Gringotts Exchange', 1200, 'Medium', ARRAY['dynamic-programming'], 35,
  E'Given coin denominations and an amount, find the minimum number of coins needed to make that amount.\n\nInput format:\nThe first line contains the amount and the number of coin types k. The second line contains k coin values.\n\nOutput format:\nThe minimum number of coins, or -1 if impossible.',
  E'11 3\n1 2 5',
  '3',
  'sample', 30),

  ('grid-paths', 'Enchanted Maze', 1500, 'Hard', ARRAY['dynamic-programming', 'graphs'], 60,
  E'Count the number of paths from the top-left to the bottom-right of an n x n grid moving only right or down, avoiding blocked cells.\n\nInput format:\nThe first line contains n. The next n lines each contain n characters, where ''.'' is open and ''#'' is blocked.\n\nOutput format:\nThe number of paths modulo 1000000007.',
  E'3\n...\n.#.\n...',
  '2',
  'sample', 25)
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  rating = EXCLUDED.rating,
  difficulty = EXCLUDED.difficulty,
  tags = EXCLUDED.tags,
  points = EXCLUDED.points,
  description = EXCLUDED.description,
  sample_input = EXCLUDED.sample_input,
  sample_output = EXCLUDED.sample_output,
  source = EXCLUDED.source,
  popularity = EXCLUDED.popularity;
