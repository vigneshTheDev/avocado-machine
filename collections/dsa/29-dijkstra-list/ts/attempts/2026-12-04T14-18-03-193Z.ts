import type { WeightedAdjacencyList } from "./types";

export default function dijkstra_list(
  source: number,
  sink: number,
  graph: WeightedAdjacencyList,
): number[] {
  if (source === sink) return [source];

  const seen = new Array(graph.length).fill(false);
  const dist = new Array(graph.length).fill(Infinity);
  const prev = new Array(graph.length).fill(-1);

  dist[source] = 0;

  while (hasUnvisited(seen, dist)) {
    const curr = lowestDistance(seen, dist);
    seen[curr] = true;
    const adjs = graph[curr];
    for (let i = 0; i < adjs.length; i++) {
      const edge = adjs[i];
      const d = dist[curr] + edge.weight;
      if (dist[edge.to] > d) {
        dist[edge.to] = d;
        prev[edge.to] = curr;
      }
    }
  }

  if (prev[sink] === -1) return [];

  let curr = sink;
  const out: number[] = [];

  while (prev[curr] !== -1) {
    out.push(curr);
    curr = prev[curr];
  }

  out.push(source);
  return out.toReversed();
}

function hasUnvisited(seen: boolean[], dist: number[]): boolean {
  return seen.some((s, i) => dist[i] < Infinity && !s);
}

function lowestDistance(seen: boolean[], dist: number[]): number {
  let lo = Infinity;
  let idx = -1;
  for (let i = 0; i < dist.length; i++) {
    if (seen[i]) continue;

    if (dist[i] < lo) {
      lo = dist[i];
      idx = i;
    }
  }
  return idx;
}
