import { useEffect, useRef, useState } from "react";
import { randomWalls, search } from "../lib/pathfinding";

const ALGORITHMS = ["BFS", "A*", "DFS"];
const CELL = { wide: 40, narrow: 32 };
const WAVE_MS = 1500;
const ROUTE_MS = 650;
const NARROW = 700;

/**
 * A grid with a live search from "You" to "Offer" that runs around the text on top of it.
 * Drag over cells to add or remove walls, or drag either end. The text is a wall too.
 */
export default function PathField({ children }) {
  const field = useRef(null);
  const canvas = useRef(null);
  const copy = useRef(null);
  const controls = useRef({});
  const [algorithm, setAlgorithm] = useState("BFS");
  const [result, setResult] = useState(null);
  const [ends, setEnds] = useState(null);

  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const board = canvas.current;
    const ctx = board.getContext("2d");
    let grid; // { cols, rows, size, left, solid, walls, start, goal }
    let found = { order: [], path: [] };
    let kind = "BFS";
    let started = 0;
    let frame = 0;
    let paintWith = null; // while dragging: 1 adds walls, 0 removes them, or "start" / "goal"
    let lastCell = null;
    let colours = {};

    const readColours = () => {
      const style = getComputedStyle(field.current);
      const get = (name) => style.getPropertyValue(name).trim();
      colours = { line: get("--s-line"), wall: get("--wall"), page: get("--s-bg"), accent: get("--s-accent"), on: get("--s-on-accent") };
    };

    const solve = (wave) => {
      found = search({ ...grid, walls: grid.walls.map((wall, i) => wall || grid.solid[i]) }, grid.start, grid.goal, kind);
      started = wave && !calm ? performance.now() : -Infinity;
      setResult({ algorithm: kind, searched: found.order.length, steps: Math.max(0, found.path.length - 1) });
      const at = (cell) => ({ left: grid.left + (cell % grid.cols) * grid.size, top: Math.floor(cell / grid.cols) * grid.size });
      setEnds({ start: at(grid.start), goal: at(grid.goal), size: grid.size, flip: (grid.goal % grid.cols) > grid.cols / 2 });
      if (calm) draw(performance.now());
    };

    const newWalls = () => {
      const near = (cell) => [0, 1, -1, grid.cols, -grid.cols].map((d) => cell + d);
      grid.walls = randomWalls({ ...grid, walls: grid.solid }, grid.start, grid.goal, new Set([...near(grid.start), ...near(grid.goal)]));
    };

    const layOut = () => {
      if (!field.current) return;
      const { clientWidth: w, clientHeight: h } = field.current;
      const size = w < NARROW ? CELL.narrow : CELL.wide;
      const cols = Math.floor(w / size);
      const rows = Math.floor(h / size);
      const left = Math.floor((w - cols * size) / 2);
      const scale = Math.min(2, devicePixelRatio || 1);
      Object.assign(board, { width: w * scale, height: h * scale });
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      // The text blocks the cells underneath it
      const outer = field.current.getBoundingClientRect();
      const inner = copy.current.getBoundingClientRect();
      const box = {
        x1: Math.floor((inner.left - outer.left - left) / size), x2: Math.ceil((inner.right - outer.left - left) / size),
        y1: Math.floor((inner.top - outer.top) / size), y2: Math.ceil((inner.bottom - outer.top) / size),
      };
      const solid = Array.from({ length: cols * rows }, (_, i) => {
        const [x, y] = [i % cols, Math.floor(i / cols)];
        return x >= box.x1 && x < box.x2 && y >= box.y1 && y < box.y2 ? 1 : 0;
      });
      const beside = box.x2 < cols - 5; // is there room next to the text?
      grid = {
        cols, rows, size, left, solid,
        start: (rows - 2) * cols + 1,
        goal: (beside ? 2 : rows - 2) * cols + cols - 3,
      };
      for (const end of ["start", "goal"]) if (solid[grid[end]]) grid.solid[grid[end]] = 0;
      newWalls();
      solve(true);
    };

    const draw = (now) => {
      const { cols, rows, size, left, solid, walls } = grid;
      const time = now - started;
      ctx.clearRect(0, 0, board.width, board.height);
      const place = (cell) => [left + (cell % cols) * size, Math.floor(cell / cols) * size];

      ctx.fillStyle = colours.line;
      for (let i = 0; i < solid.length; i++) {
        if (solid[i]) continue;
        const [x, y] = place(i);
        ctx.fillRect(x, y, size, 1);
        ctx.fillRect(x, y, 1, size);
        if ((i + 1) % cols === 0 || solid[i + 1]) ctx.fillRect(x + size, y, 1, size + 1);
        if (i + cols >= cols * rows || solid[i + cols]) ctx.fillRect(x, y + size, size + 1, 1);
      }

      // Searched cells, brightest where the search is right now
      const { order, path } = found;
      ctx.fillStyle = colours.accent;
      order.forEach((cell, i) => {
        const age = time - (i / order.length) * WAVE_MS;
        if (age < 0) return;
        const grown = Math.min(1, age / 180);
        const [x, y] = place(cell);
        const inset = ((1 - grown) * size) / 2;
        ctx.globalAlpha = 0.14 + 0.5 * Math.max(0, 1 - age / 420);
        ctx.fillRect(x + 1 + inset, y + 1 + inset, size - 1 - inset * 2, size - 1 - inset * 2);
      });
      ctx.globalAlpha = 1;

      ctx.fillStyle = colours.wall;
      walls.forEach((wall, i) => {
        if (!wall) return;
        const [x, y] = place(i);
        ctx.fillRect(x, y, size + 1, size + 1);
      });

      // The route, with its corners cut like a metro map
      const drawn = Math.min(1, Math.max(0, (time - WAVE_MS) / ROUTE_MS));
      if (path.length > 1 && drawn > 0) {
        const points = path.map((cell) => place(cell).map((v) => v + size / 2));
        const length = (points.length - 1) * drawn;
        ctx.beginPath();
        ctx.moveTo(...points[0]);
        for (let i = 1; i <= Math.ceil(length); i++) {
          const [px, py] = points[i - 1];
          const part = Math.min(1, length - (i - 1));
          const [x, y] = [px + (points[i][0] - px) * part, py + (points[i][1] - py) * part];
          const after = points[i + 1];
          const turns = after && part === 1 && i < length && (after[0] - x) * (y - py) - (after[1] - y) * (x - px) !== 0;
          if (turns) {
            const cut = 0.32;
            ctx.lineTo(x - (x - px) * cut, y - (y - py) * cut);
            ctx.lineTo(x + (after[0] - x) * cut, y + (after[1] - y) * cut);
          } else ctx.lineTo(x, y);
        }
        Object.assign(ctx, { strokeStyle: colours.accent, lineWidth: size * 0.26, lineJoin: "round", lineCap: "butt" });
        ctx.stroke();

        if (drawn === 1 && !calm) {
          const along = ((now / 95) % (points.length + 14)) - 7; // pauses out of sight between runs
          const i = Math.floor(along);
          if (i >= 0 && i < points.length - 1) {
            const [x, y] = points[i].map((v, axis) => v + (points[i + 1][axis] - v) * (along - i));
            ctx.fillStyle = colours.on;
            ctx.fillRect(x - size * 0.09, y - size * 0.09, size * 0.18, size * 0.18);
          }
        }
      }
      for (const end of [grid.start, grid.goal]) {
        const [x, y] = place(end);
        ctx.fillStyle = colours.accent;
        ctx.fillRect(x + 1, y + 1, size - 1, size - 1);
        if (end === grid.start) {
          ctx.fillStyle = colours.page;
          ctx.fillRect(x + size * 0.28, y + size * 0.28, size * 0.46, size * 0.46);
        }
      }
    };
    const loop = (now) => {
      draw(now);
      frame = requestAnimationFrame(loop);
    };

    /* Drawing walls and moving the ends */
    const cellAt = (e) => {
      const box = board.getBoundingClientRect();
      const x = Math.floor((e.clientX - box.left - grid.left) / grid.size);
      const y = Math.floor((e.clientY - box.top) / grid.size);
      return x < 0 || y < 0 || x >= grid.cols || y >= grid.rows ? null : y * grid.cols + x;
    };
    const apply = (cell) => {
      if (cell === null || grid.solid[cell]) return;
      if (paintWith === "start" || paintWith === "goal") {
        const other = paintWith === "start" ? grid.goal : grid.start;
        if (cell !== other && !grid.walls[cell]) grid[paintWith] = cell;
      } else if (cell !== grid.start && cell !== grid.goal) grid.walls[cell] = paintWith;
    };
    const down = (e) => {
      const cell = cellAt(e);
      if (e.button || cell === null || grid.solid[cell]) return;
      board.setPointerCapture(e.pointerId);
      paintWith = cell === grid.start ? "start" : cell === grid.goal ? "goal" : grid.walls[cell] ? 0 : 1;
      lastCell = cell;
      apply(cell);
      solve(false);
    };
    const move = (e) => {
      if (paintWith === null) return;
      const cell = cellAt(e);
      if (cell === null || cell === lastCell) return;
      // Fills the cells between two events, so quick strokes have no gaps
      const [x1, y1, x2, y2] = [lastCell % grid.cols, Math.floor(lastCell / grid.cols), cell % grid.cols, Math.floor(cell / grid.cols)];
      const count = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
      for (let i = 1; i <= count; i++) apply(Math.round(y1 + ((y2 - y1) * i) / count) * grid.cols + Math.round(x1 + ((x2 - x1) * i) / count));
      lastCell = cell;
      solve(false);
    };
    const up = () => {
      if (paintWith === null) return;
      paintWith = null;
      solve(true);
    };

    controls.current = {
      use: (next) => {
        kind = next;
        solve(true);
      },
      shuffle: () => {
        newWalls();
        solve(true);
      },
      clear: () => {
        grid.walls = grid.walls.map(() => 0);
        solve(true);
      },
    };

    readColours();
    layOut();
    const onTheme = () => {
      readColours();
      if (calm) draw(performance.now());
    };
    // Again when the window changes, or when the text takes its real size once its font is there
    const sizeNow = () => `${field.current.clientWidth} ${field.current.clientHeight} ${copy.current.offsetWidth} ${copy.current.offsetHeight}`;
    let size = sizeNow();
    const resizer = new ResizeObserver(() => {
      if (!field.current || sizeNow() === size) return;
      size = sizeNow();
      layOut();
    });
    resizer.observe(field.current);
    resizer.observe(copy.current);
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !calm) frame = requestAnimationFrame(loop);
    });
    watcher.observe(board);
    window.addEventListener("suite-theme", onTheme);
    board.addEventListener("pointerdown", down);
    board.addEventListener("pointermove", move);
    board.addEventListener("pointerup", up);
    board.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      window.removeEventListener("suite-theme", onTheme);
      board.removeEventListener("pointerdown", down);
      board.removeEventListener("pointermove", move);
      board.removeEventListener("pointerup", up);
      board.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <section className="path-hero">
      <div className="path-bar">
        <p role="status">
          {result && (result.steps
            ? <><b>{result.algorithm}</b> searched {result.searched} cells and found a route of {result.steps} steps.</>
            : <><b>{result.algorithm}</b> searched {result.searched} cells. There is no way through, so remove a wall.</>)}
        </p>
        <div>
          <div className="segments" role="group" aria-label="Search algorithm">
            {ALGORITHMS.map((name) => (
              <button key={name} type="button" aria-pressed={algorithm === name} onClick={() => { setAlgorithm(name); controls.current.use(name); }}>{name}</button>
            ))}
          </div>
          <button type="button" className="s-btn quiet small" onClick={() => controls.current.shuffle()}>New walls</button>
          <button type="button" className="s-btn quiet small" onClick={() => controls.current.clear()}>Clear</button>
        </div>
        <span className="path-tip">Drag on the grid to draw walls. Move either end.</span>
      </div>
      <div className="path-field" ref={field}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="path-copy s-wrap"><div ref={copy}>{children}</div></div>
        {ends && (
          <div aria-hidden="true">
            <span className="path-end" style={{ ...ends.start, height: ends.size, marginLeft: ends.size }}>You</span>
            <span className={`path-end${ends.flip ? " before" : ""}`} style={{ ...ends.goal, height: ends.size, marginLeft: ends.flip ? 0 : ends.size }}>Offer</span>
          </div>
        )}
      </div>
    </section>
  );
}
