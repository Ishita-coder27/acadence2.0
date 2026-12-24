import assert from "node:assert/strict";
import test from "node:test";
import { randomWalls, search } from "./pathfinding.js";

const read = (picture) => {
  const rows = picture.trim().split(/\s+/);
  const cells = rows.join("");
  return { grid: { cols: rows[0].length, rows: rows.length, walls: [...cells].map((c) => (c === "#" ? 1 : 0)) }, start: cells.indexOf("S"), goal: cells.indexOf("G") };
};
const MAZE = "S.#..... ..#.###. ..#.#... ....#.#. ###.#.#G ......#.";

test("BFS and A* find a shortest route, and A* searches less", () => {
  const { grid, start, goal } = read(MAZE);
  const bfs = search(grid, start, goal, "BFS");
  const star = search(grid, start, goal, "A*");
  assert.equal(bfs.path.length, star.path.length);
  assert.ok(star.order.length <= bfs.order.length);
  const open = read("S......... .......... .......... .......... .........G");
  assert.equal(search(open.grid, open.start, open.goal, "BFS").path.length, 14);
  assert.ok(search(open.grid, open.start, open.goal, "A*").order.length < 50);
});

test("every route is connected, avoids walls and joins both ends", () => {
  const { grid, start, goal } = read(MAZE);
  for (const algorithm of ["BFS", "A*", "DFS"]) {
    const { path } = search(grid, start, goal, algorithm);
    assert.equal(path[0], start);
    assert.equal(path.at(-1), goal);
    path.forEach((cell, i) => {
      assert.ok(!grid.walls[cell]);
      if (i) assert.ok([1, grid.cols].includes(Math.abs(cell - path[i - 1])), algorithm);
    });
  }
});

test("BFS visits cells in order of distance", () => {
  const { grid, start, goal } = read("....... ...S... ......G");
  const far = (cell) => Math.abs((cell % 7) - 3) + Math.abs(Math.floor(cell / 7) - 1);
  const distances = search(grid, start, goal, "BFS").order.map(far);
  assert.deepEqual(distances, [...distances].sort((a, b) => a - b));
});

test("open ground gives a route with a single turn", () => {
  const { grid, start, goal } = read("S..... ...... .....G");
  const { path } = search(grid, start, goal, "BFS");
  const turns = path.slice(2).filter((cell, i) => cell - path[i + 1] !== path[i + 1] - path[i]).length;
  assert.equal(turns, 1);
});

test("a walled-in goal gives no route", () => {
  const { grid, start, goal } = read("S..#. ...## ...#G");
  for (const algorithm of ["BFS", "A*", "DFS"]) assert.deepEqual(search(grid, start, goal, algorithm).path, []);
});

test("random walls never block the way or touch kept cells", () => {
  const { grid, start, goal } = read(Array(9).fill(".".repeat(16)).join(" ").replace(".", "S").replace(/\.$/, "G"));
  for (let i = 0; i < 40; i++) {
    const keep = new Set([start, goal, 40, 41]);
    const walls = randomWalls(grid, start, goal, keep);
    assert.ok([...keep].every((cell) => !walls[cell]));
    assert.ok(search({ ...grid, walls }, start, goal, "BFS").path.length);
  }
});
