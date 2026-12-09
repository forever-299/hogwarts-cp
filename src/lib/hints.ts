const FALLBACK_HINTS: Record<string, string[]> = {
  arrays: [
    "Think about what data structure lets you look things up instantly — a hash map might be your wand of choice.",
    "Try a single pass: for each element, ask 'have I already seen the piece I need?'",
    "Watch the edges: empty inputs, duplicates, and the element pairing with itself.",
  ],
  strings: [
    "Strings are just arrays in disguise — iterate character by character and keep your invariants clear.",
    "Consider whether trimming, splitting, or mapping characters to counts simplifies things.",
    "Check edge cases: empty strings, single characters, and case sensitivity.",
  ],
  graphs: [
    "Ask yourself first: is this a shortest path, a connectivity, or an ordering question?",
    "BFS gives shortest paths when edges are equal weight; reach for Dijkstra when they are not.",
    "Careful with cycles — a visited set is your protective charm.",
  ],
  "dynamic-programming": [
    "Define the state clearly: what does dp[i] mean? Write it as a sentence before any code.",
    "Find the recurrence: how does a smaller answer build the next one?",
    "Start from the base cases and make sure your loops visit states in a valid order.",
  ],
  greedy: [
    "Greedy works when local optimal choices never hurt the global answer — try to argue why before coding.",
    "Sorting the input first often turns a messy problem into an obvious greedy one.",
    "Test your greedy against a brute force on small random inputs to catch traps.",
  ],
  trees: [
    "Most tree questions surrender to recursion: solve for a single node assuming children are solved.",
    "Two DFS passes (down then up) can answer questions about paths through each node.",
    "Remember trees have no cycles — visited sets are optional, parent checks are not.",
  ],
  "binary-search": [
    "Binary search applies to any monotonic answer: if 'x works' implies 'smaller also works', you can search.",
    "Be precise about your loop invariant — is the answer in [lo, hi] or (lo, hi)?",
    "Watch for off-by-one errors at the boundaries; test with tiny arrays.",
  ],
  sorting: [
    "Sometimes the answer becomes trivial after sorting — think about what order reveals.",
    "Sorting n log n is fine unless constraints demand counting sort or similar.",
    "Stability matters when equal elements carry extra information.",
  ],
  "hash-table": [
    "A hash map trades memory for instant lookups — often the difference between O(n) and O(n^2).",
    "Store what you will need later: index, count, or first occurrence.",
    "Beware collisions on weird keys; in practice, trust the built-in map.",
  ],
};

export function fallbackHints(tags: string[]): string[] {
  const out: string[] = [];
  for (const tag of tags) {
    const hints = FALLBACK_HINTS[tag];
    if (hints) out.push(...hints);
    if (out.length >= 3) break;
  }
  if (out.length === 0) {
    out.push(
      "Read the constraints carefully — they usually hint at the expected complexity.",
      "Try solving a tiny version by hand first, then look for a pattern.",
      "Check edge cases: empty input, single element, and maximum size."
    );
  }
  return out.slice(0, 3);
}
