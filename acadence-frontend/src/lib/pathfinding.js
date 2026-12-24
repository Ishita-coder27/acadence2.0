// Searches a grid the way textbooks do, and remembers the order cells were visited in.
// A grid is { cols, rows, walls }, where walls[y * cols + x] is truthy for a blocked cell.
const STEPS = [[1, 0], [0, -1], [0, 1], [-1, 0]];

const neighbours = ({ cols, rows, walls }, cell) => {
  const x = cell % cols;
  const y = (cell - x) / cols;
  return STEPS.flatMap(([dx, dy]) => {
    const [nx, ny] = [x + dx, y + dy];
    const next = ny * cols + nx;
    return nx < 0 || ny < 0 || nx >= cols || ny >= rows || walls[next] ? [] : [next];
  });
};

/** Walks back from the goal along falling distances, turning only when it has to. */
function straightest(grid, distance, start, goal) {
  const path = [goal];
  let direction = 0;
  while (path[0] !== start) {
    const here = path[0];
    const closer = neighbours(grid, here).filter((n) => distance.get(n) === distance.get(here) - 1);
    const next = closer.includes(here + direction) ? here + direction : closer[0];
    direction = next - here;
    path.unshift(next);
  }
  return path;
}

function shortest(grid, start, goal, guess) {
  const distance = new Map([[start, 0]]);
  const open = [start];
  const order = [];
  const closed = new Set();
  const cost = (cell) => distance.get(cell) + guess(cell);
  while (open.length) {
    // The lowest cost first, and among equals the one that was found last. With no guess that is a plain queue.
    let best = 0;
    for (let i = 1; i < open.length; i++) {
      const gain = cost(open[best]) - cost(open[i]);
      if (gain > 0 || (gain === 0 && guess(open[i]) < guess(open[best]))) best = i;
    }
    const [cell] = open.splice(best, 1);
    if (closed.has(cell)) continue;
    closed.add(cell);
    order.push(cell);
    if (cell === goal) return { order, path: straightest(grid, distance, start, goal) };
    for (const next of neighbours(grid, cell)) {
      const far = distance.get(cell) + 1;
      if (far < (distance.get(next) ?? Infinity)) {
        distance.set(next, far);
        open.push(next);
      }
    }
  }
  return { order, path: [] };
}

function depthFirst(grid, start, goal) {
  const from = new Map([[start, null]]);
  const stack = [start];
  const order = [];
  const seen = new Set();
  while (stack.length) {
    const cell = stack.pop();
    if (seen.has(cell)) continue;
    seen.add(cell);
    order.push(cell);
    if (cell === goal) {
      const path = [];
      for (let at = goal; at !== null; at = from.get(at)) path.unshift(at);
      return { order, path };
    }
    for (const next of neighbours(grid, cell)) {
      if (seen.has(next)) continue;
      from.set(next, cell);
      stack.push(next);
    }
  }
  return { order, path: [] };
}

/** Returns the cells in the order they were searched, and the route (empty if there is none). */
export function search(grid, start, goal, algorithm) {
  if (algorithm === "DFS") return depthFirst(grid, start, goal);
  const [gx, gy] = [goal % grid.cols, Math.floor(goal / grid.cols)];
  const guess = algorithm === "A*" ? (cell) => Math.abs((cell % grid.cols) - gx) + Math.abs(Math.floor(cell / grid.cols) - gy) : () => 0;
  return shortest(grid, start, goal, guess);
}

/** Random walls that always leave a way through. `keep` cells are never touched. */
export function randomWalls({ cols, rows, walls: solid }, start, goal, keep, random = Math.random) {
  for (let density = 0.3; density > 0; density -= 0.03) {
    const walls = solid.map((blocked, cell) => (blocked ? 0 : !keep.has(cell) && random() < density ? 1 : 0));
    const both = walls.map((wall, cell) => wall || solid[cell]);
    if (search({ cols, rows, walls: both }, start, goal, "BFS").path.length) return walls;
  }
  return solid.map(() => 0);
}
