import type { WeightedAdjacencyList } from "./types";

export default function dfs(
  graph: WeightedAdjacencyList,
  source: number,
  needle: number,
): number[] | null {
  const path: number[] = [];
  if (walk(graph, source, needle, [], path)) return path;
  return null;
}

function walk(
  graph: WeightedAdjacencyList,
  curr: number,
  needle: number,
  seen: boolean[],
  path: number[],
) {
  if (seen[curr]) return false;

  seen[curr] = true;
  path.push(curr);
  if (curr === needle) return true;

  const adjList = graph[curr];
  for (let i = 0; i < adjList.length; i++) {
    const edge = adjList[i];
    if (walk(graph, edge.to, needle, seen, path)) return true;
  }

  path.pop();
  return false;
}
