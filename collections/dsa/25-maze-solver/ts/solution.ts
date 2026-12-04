import type { Point } from "./types";

const directions = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export default function solve(
  maze: string[],
  wall: string,
  start: Point,
  end: Point,
): Point[] {
  if (maze.length === 0 || maze[0].length === 0) return [];

  const seen = new Array(maze.length)
    .fill(null)
    .map(() => new Array(maze[0].length).fill(false));
  const path: Point[] = [];
  if (walk(maze, wall, start, end, seen, path)) return path;
  return [];
}

function walk(
  maze: string[],
  wall: string,
  curr: Point,
  end: Point,
  seen: boolean[][],
  path: Point[],
): boolean {
  if (
    curr.x < 0 ||
    curr.x >= maze[0].length ||
    curr.y < 0 ||
    curr.y >= maze.length
  )
    return false;
  if (seen[curr.y][curr.x]) return false;
  const char = maze[curr.y][curr.x];
  if (char === wall) return false;
  if (curr.x === end.x && curr.y === end.y) {
    path.push(curr);
    return true;
  }

  seen[curr.y][curr.x] = true;
  path.push(curr);

  for (let [x, y] of directions) {
    const next = { x: curr.x + x, y: curr.y + y };
    const found = walk(maze, wall, next, end, seen, path);
    if (found) return true;
  }
  path.pop();
  return false;
}
