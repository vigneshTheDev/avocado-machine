import type { WeightedAdjacencyList } from "./types";

export default function dijkstra_list(
  source: number,
  sink: number,
  graph: WeightedAdjacencyList,
): number[] {
  if (source === sink) return [source];

  const seen = new Array(graph.length).fill(false);
  const prev = new Array(graph.length).fill(-1);
  const dist = new Array(graph.length).fill(Infinity);

  dist[source] = 0;

  while (hasUnseenNodes(seen, dist)) {
    const lo = nearestNode(seen, dist);
    seen[lo] = true;

    const adjs = graph[lo];
    for (let edge of adjs) {
      if (dist[edge.to] > dist[lo] + edge.weight) {
        dist[edge.to] = dist[lo] + edge.weight;
        prev[edge.to] = lo;
      }
    }
  }

  if (prev[sink] === -1) return [];

  let out: number[] = [];
  let curr = sink;
  while (prev[curr] !== -1) {
    out.push(curr);
    curr = prev[curr];
  }
  out.push(source);
  return out.toReversed();
}

function hasUnseenNodes(seen: boolean[], dist: number[]): boolean {
  return seen.some((s, i) => !s && dist[i] < Infinity);
}

function nearestNode(seen: boolean[], dist: number[]): number {
  let minDist = Infinity;
  let idx = -1;
  for (let i = 0; i < seen.length; i++) {
    if (seen[i]) continue;
    if (dist[i] < minDist) {
      minDist = dist[i];
      idx = i;
    }
  }
  return idx;
}
