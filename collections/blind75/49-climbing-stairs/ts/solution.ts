export function climbStairs(n: number): number {
  return dfs(n);
}

function dfs(n: number, cache: Record<number, number> = {}) {
  if (n < 1) return 0;
  if (n <= 2) return n;

  if (cache[n]) return cache[n];
  cache[n] = dfs(n - 1, cache) + dfs(n - 2, cache);
  return cache[n];
}
