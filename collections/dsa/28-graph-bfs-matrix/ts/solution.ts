import type { WeightedAdjacencyMatrix } from "./types";

export default function bfs(
  graph: WeightedAdjacencyMatrix,
  source: number,
  needle: number,
): number[] | null {
  if (source === needle) return [source];

  const seen = new Array(graph.length).fill(false);
  const prev = new Array(graph.length).fill(-1);
  const queue = [source];

  seen[source] = true;

  while (queue.length) {
    let curr = queue.shift()!;
    if (curr === needle) break;

    const adjList = graph[curr];
    for (let i = 0; i < adjList.length; i++) {
      if (adjList[i] === 0 || seen[i]) continue;

      seen[i] = true;
      prev[i] = curr;
      queue.push(i);
    }
  }

  if (prev[needle] === -1) return null;

  const out: number[] = [];
  let curr = needle;
  while (prev[curr] !== -1) {
    out.push(curr);
    curr = prev[curr];
  }
  return [source, ...out.toReversed()];
}
