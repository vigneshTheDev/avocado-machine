import type { WeightedAdjacencyList } from "./types";

export default function bfs(
  graph: WeightedAdjacencyList,
  source: number,
  needle: number,
): number[] | null {
  if (source === needle) return [source];

  const seen = new Array(graph.length).fill(false);
  const prev = new Array(graph.length).fill(-1);
  const queue = [source];

  seen[source] = true;

  while (queue.length) {
    const curr = queue.shift()!;
    if (curr === needle) break;

    const adjs = graph[curr];
    for (let edge of adjs) {
      if (seen[edge.to]) continue;

      seen[edge.to] = true;
      prev[edge.to] = curr;
      queue.push(edge.to);
    }
  }

  if (prev[needle] === -1) return null;

  const out: number[] = [];
  let curr = needle;
  while (prev[curr] !== -1) {
    out.push(curr);
    curr = prev[curr];
  }

  out.push(source);
  return out.toReversed();
}
