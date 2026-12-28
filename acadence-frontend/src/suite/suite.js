// Acadence suite: the behaviour shared by every app.
// Edit this file in acadence-suite/shared, then run `node sync-ui.mjs`.

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const token = (name, from = root) => getComputedStyle(from).getPropertyValue(name).trim();
const sharp = () => Math.min(2, window.devicePixelRatio || 1);

const COLOURS = ["--app-acadence", "--app-codevanta", "--app-voca", "--app-resume"];

/* ---------------------------------- Theme --------------------------------- */

const THEME_KEY = "suite-theme";

export const getTheme = () => root.dataset.theme || "dark";

export function setTheme(theme) {
  if (root.dataset.theme && root.dataset.theme !== theme) {
    root.classList.add("theme-fade");
    setTimeout(() => root.classList.remove("theme-fade"), 300);
  }
  root.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private windows may refuse storage. The theme still applies to this page.
  }
  window.dispatchEvent(new CustomEvent("suite-theme", { detail: theme }));
}

/** Call once at start. */
export function startSuite(app) {
  root.dataset.app = app;
  // index.html already chose the theme before the first paint (see theme.html)
  setTheme(root.dataset.theme || "dark");
  startBackdrop();
  startSliding();
  // The app that sent people here covered the screen in this app's colour. Clear it from the same spot.
  if (/[?#&]theme=/.test(window.location.href) && !window.location.pathname.startsWith("/open/")) {
    cells({ mode: "uncover", colours: [token("--s-accent")], origin: { x: 0.5, y: 0.97 } });
  }
}

/* -------------------------------- Backdrop -------------------------------- */

const GRID = 44;
const FRAME_MS = 1000 / 40;
const ROUTE = { cellMs: 230, length: 15, turn: 0.24, every: 230000 }; // one route for this many square pixels
const GLOW_MS = 1100;
const WAVE = { cellMs: 34, reach: 17, fade: 420 };
const DIRECTIONS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Behind every page: a grid with routes finding their way across it. Cells light up around the pointer. */
function startBackdrop() {
  const canvas = Object.assign(document.createElement("canvas"), { className: "s-backdrop" });
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  const glows = new Map(); // "x,y" of a cell -> when the pointer was there
  let waves = [];
  let routes = [];
  let look = {};
  let cols;
  let rows;

  const readLook = () => {
    const dark = getTheme() === "dark";
    const own = token("--s-accent");
    look = {
      line: token("--s-line"), own, lineAlpha: dark ? 0.34 : 0.5, routeAlpha: dark ? 0.46 : 0.4, glowAlpha: dark ? 0.3 : 0.2,
      // Mostly this app's colour, with the others passing through
      colours: [own, own, ...COLOURS.map((c) => token(c))],
    };
  };
  const newRoute = (anywhere) => {
    const direction = Math.floor(Math.random() * 4);
    const [dx, dy] = DIRECTIONS[direction];
    const x = anywhere || !dx ? Math.floor(Math.random() * cols) : dx > 0 ? -1 : cols;
    const y = anywhere || !dy ? Math.floor(Math.random() * rows) : dy > 0 ? -1 : rows;
    return { cells: [[x, y]], direction, colour: pick(look.colours), speed: 0.75 + Math.random() * 0.6, moved: 0 };
  };
  const resize = () => {
    const scale = Math.min(1.5, window.devicePixelRatio || 1);
    Object.assign(canvas, { width: window.innerWidth * scale, height: window.innerHeight * scale });
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    cols = Math.ceil(window.innerWidth / GRID);
    rows = Math.ceil(window.innerHeight / GRID);
    const count = Math.max(3, Math.round((window.innerWidth * window.innerHeight) / ROUTE.every) + 2);
    routes = Array.from({ length: count }, () => newRoute(true));
  };

  const advance = (route, time) => {
    route.moved += (time * route.speed) / ROUTE.cellMs;
    while (route.moved >= 1) {
      route.moved -= 1;
      const [x, y] = route.cells[0];
      if (Math.random() < ROUTE.turn) route.direction = (route.direction + pick([1, 3])) % 4;
      const [dx, dy] = DIRECTIONS[route.direction];
      route.cells.unshift([x + dx, y + dy]);
      route.cells.length = Math.min(route.cells.length, ROUTE.length);
      const [tx, ty] = route.cells.at(-1);
      if (tx < -1 || ty < -1 || tx > cols || ty > rows) Object.assign(route, newRoute(false));
    }
  };
  const drawRoute = ({ cells: path, moved, colour }) => {
    const centre = ([x, y]) => [(x + 0.5) * GRID, (y + 0.5) * GRID];
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    for (let i = 1; i < path.length; i++) {
      const [x1, y1] = centre(path[i - 1]);
      const [x2, y2] = centre(path[i]);
      // The first piece is still growing and the last one shrinking, so it glides
      const from = i === 1 ? 1 - moved : 0;
      ctx.globalAlpha = look.routeAlpha * (1 - (i - 1 + moved) / ROUTE.length) ** 1.4;
      ctx.beginPath();
      ctx.moveTo(x1 + (x2 - x1) * from, y1 + (y2 - y1) * from);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      const next = path[i + 1];
      if (next && next[0] !== path[i - 1][0] && next[1] !== path[i - 1][1]) ctx.fillRect(x2 - 5, y2 - 5, 10, 10); // a stop at each turn
    }
    if (path.length > 1) {
      const [x1, y1] = centre(path[0]);
      const [x2, y2] = centre(path[1]);
      ctx.globalAlpha = Math.min(1, look.routeAlpha * 1.5);
      ctx.fillRect(x2 + (x1 - x2) * moved - 4, y2 + (y1 - y2) * moved - 4, 8, 8);
    }
  };

  const draw = (now) => {
    const { innerWidth: w, innerHeight: h } = window;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = look.lineAlpha;
    ctx.fillStyle = look.line;
    for (let x = 0; x <= cols; x++) ctx.fillRect(x * GRID, 0, 1, h);
    for (let y = 0; y <= rows; y++) ctx.fillRect(0, y * GRID, w, 1);

    ctx.fillStyle = look.own;
    const light = (x, y, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.fillRect(x * GRID + 1, y * GRID + 1, GRID - 1, GRID - 1);
    };
    for (const [key, since] of glows) {
      const left = 1 - (now - since) / GLOW_MS;
      if (left <= 0) glows.delete(key);
      else light(...key.split(",").map(Number), look.glowAlpha * left ** 2);
    }
    waves = waves.filter(({ since }) => now - since < WAVE.reach * WAVE.cellMs + WAVE.fade);
    for (const { x, y, since } of waves) {
      for (let dx = -WAVE.reach; dx <= WAVE.reach; dx++) {
        const rest = WAVE.reach - Math.abs(dx);
        for (let dy = -rest; dy <= rest; dy++) {
          const far = Math.abs(dx) + Math.abs(dy);
          const age = now - since - far * WAVE.cellMs;
          if (age > 0 && age < WAVE.fade) light(x + dx, y + dy, look.glowAlpha * 1.1 * (1 - age / WAVE.fade) * (1 - far / WAVE.reach));
        }
      }
    }
    ctx.lineWidth = 3;
    routes.forEach(drawRoute);
    ctx.globalAlpha = 1;
  };

  let last = 0;
  const loop = (now) => {
    requestAnimationFrame(loop); // the browser stops this by itself while the tab is hidden
    const passed = now - last;
    if (passed < FRAME_MS) return;
    last = now;
    for (const route of routes) advance(route, Math.min(passed, 200));
    draw(now);
  };

  readLook();
  resize();
  window.addEventListener("resize", () => {
    resize();
    if (calm.matches) draw(0);
  });
  window.addEventListener("suite-theme", () => {
    readLook();
    routes.forEach((route) => (route.colour = pick(look.colours)));
    if (calm.matches) draw(0);
  });
  if (calm.matches) return draw(0); // the grid stays, nothing moves

  for (const route of routes) for (let i = 0; i < ROUTE.length; i++) advance(route, ROUTE.cellMs); // already under way
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch") glows.set(`${Math.floor(e.clientX / GRID)},${Math.floor(e.clientY / GRID)}`, performance.now());
  }, { passive: true });
  window.addEventListener("pointerdown", (e) => {
    waves = [...waves.slice(-2), { x: Math.floor(e.clientX / GRID), y: Math.floor(e.clientY / GRID), since: performance.now() }];
  }, { passive: true });
  requestAnimationFrame(loop);
}

/* ------------------------------ Waves of cells ---------------------------- */

const CELL = 52;
const CELL_MS = 170;

/**
 * Runs a search wave over the screen, cell by cell from `origin` (0 to 1 across the screen).
 * "cover" fills the screen, "uncover" clears it and "pulse" passes over it.
 */
function cells({ mode, colours, origin, duration = 460 }) {
  if (calm.matches || document.hidden) return Promise.resolve();
  const { innerWidth: w, innerHeight: h } = window;
  const canvas = Object.assign(document.createElement("canvas"), { className: "s-cells", width: w, height: h });
  root.append(canvas);
  const ctx = canvas.getContext("2d");
  const from = { x: Math.floor((origin.x * w) / CELL), y: Math.floor((origin.y * h) / CELL) };
  const all = [];
  for (let y = 0; y * CELL < h; y++) {
    for (let x = 0; x * CELL < w; x++) all.push({ x, y, far: Math.abs(x - from.x) + Math.abs(y - from.y), colour: colours[(x * 7 + y * 13) % colours.length] });
  }
  const farthest = Math.max(...all.map((c) => c.far));

  const paint = (time) => {
    ctx.clearRect(0, 0, w, h);
    for (const { x, y, far, colour } of all) {
      const t = Math.min(1, Math.max(0, (time - (far / farthest) * duration) / CELL_MS));
      const size = mode === "cover" ? t : mode === "uncover" ? 1 - t : Math.sin(t * Math.PI) * 0.62;
      if (size <= 0) continue;
      const side = CELL * size + (size === 1 ? 1 : 0);
      ctx.fillStyle = colour;
      ctx.fillRect(x * CELL + (CELL - side) / 2, y * CELL + (CELL - side) / 2, side, side);
    }
  };
  paint(0);
  return new Promise((done) => {
    const end = () => {
      if (mode !== "cover") canvas.remove();
      done(canvas);
    };
    const started = performance.now();
    const frame = (now) => {
      paint(now - started);
      if (now - started < duration + CELL_MS) requestAnimationFrame(frame);
      else end();
    };
    requestAnimationFrame(frame);
    setTimeout(end, duration + CELL_MS + 400); // in case the page stops drawing
  });
}

/** Marks something finished: a wave in all four colours, from a point (0 to 1) or the middle. */
export const celebrate = (origin = { x: 0.5, y: 0.5 }) => cells({ mode: "pulse", colours: COLOURS.map((c) => token(c)), origin, duration: 620 });

/* ----------------------- Things that slide into place --------------------- */

const TRAIN_MS = 420;
let lastStop = null; // where the menu's marker was, so it can start from there on the next page

/** Rides the marker of a menu line to the page that is open. */
function moveTrain(menu) {
  const stop = menu.querySelector("a.active");
  if (!stop) return;
  let train = menu.querySelector(".shell-train");
  if (!train) menu.append((train = Object.assign(document.createElement("span"), { className: "shell-train" })));
  const down = getComputedStyle(menu).display === "grid"; // on phones the line runs sideways
  const at = down ? stop.offsetTop + stop.offsetHeight / 2 : stop.offsetLeft + stop.offsetWidth / 2;
  if (train.dataset.at === String(at)) return;
  const from = train.dataset.at ? Number(train.dataset.at) : lastStop?.down === down ? lastStop.at : at;
  train.dataset.at = at;
  lastStop = { at, down };
  const place = (n) => (down ? `translate(0, ${n}px)` : `translate(${n}px, 0)`);
  train.style.transform = place(at);
  if (from === at || calm.matches) return;
  // Stretches along the line while it moves
  const long = `${1 + Math.min(3, Math.abs(at - from) / 45)}`;
  train.animate(
    [{ transform: place(from) }, { transform: `${place((from + at) / 2)} scale(${down ? `0.8, ${long}` : `${long}, 0.8`})` }, { transform: place(at) }],
    { duration: TRAIN_MS, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
  );
}

/** Puts the thumb of a row of choices behind the one that is pressed. */
function moveThumb(row) {
  const pressed = row.querySelector('[aria-pressed="true"]');
  if (!pressed) return;
  row.style.setProperty("--thumb-x", `${pressed.offsetLeft}px`);
  row.style.setProperty("--thumb-w", `${pressed.offsetWidth}px`);
  // Only slides once it has a place to slide from
  requestAnimationFrame(() => row.classList.add("ready"));
}

function startSliding() {
  let waiting = false;
  const settle = () => {
    waiting = false;
    document.querySelectorAll(".shell-menu").forEach(moveTrain);
    document.querySelectorAll(".segments").forEach(moveThumb);
  };
  const soon = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(settle);
  };
  new MutationObserver(soon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-pressed", "aria-current"] });
  window.addEventListener("resize", soon);
  document.fonts?.ready.then(soon);

  // A page comes in from the side of the menu it was on
  document.addEventListener("click", (e) => {
    const link = e.target.closest?.(".shell-menu a");
    if (!link) return;
    const stops = [...link.parentElement.querySelectorAll("a")];
    const step = Math.sign(stops.indexOf(link) - stops.findIndex((a) => a.classList.contains("active")));
    if (step) root.style.setProperty("--from-y", `${step * 34}px`);
  }, true);
}

/* --------------------------------- Points --------------------------------- */

/**
 * Sends earned points from `from` (an element) along a route to the total in the header,
 * the element marked `data-points`. Resolves when they arrive, so the total can go up then.
 */
export async function award(points, from) {
  const total = document.querySelector("[data-points]");
  if (!(points > 0) || !total || !from || calm.matches || document.hidden) return;
  const centre = (el) => {
    const box = el.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  };
  const [x1, y1] = centre(from);
  const [x2, y2] = centre(total);
  const cut = Math.min(26, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2);
  const side = Math.sign(x2 - x1);
  const rise = Math.sign(y2 - y1);
  const path = `M${x1} ${y1}L${x2 - side * cut} ${y1}L${x2} ${y1 + rise * cut}L${x2} ${y2}`;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "s-award-route");
  svg.innerHTML = `<path pathLength="1" d="${path}"/>`;
  const chip = Object.assign(document.createElement("span"), { className: "s-award", textContent: `+${points}` });
  chip.style.offsetPath = `path("${path}")`;
  root.append(svg, chip);

  const timing = { duration: 1050, easing: "cubic-bezier(0.55, 0, 0.25, 1)", fill: "both" };
  svg.firstChild.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], timing);
  const ride = chip.animate([{ offsetDistance: "0%", scale: 0.4 }, { scale: 1.15, offset: 0.12 }, { scale: 1, offset: 0.85 }, { offsetDistance: "100%", scale: 0.5 }], timing);
  await Promise.race([ride.finished, new Promise((done) => setTimeout(done, 1500))]);
  chip.remove();
  svg.firstChild.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }], { duration: 420, easing: "ease-in", fill: "both" });
  setTimeout(() => svg.remove(), 440);
  total.animate([{ scale: 1 }, { scale: 1.28 }, { scale: 1 }], { duration: 380, easing: "cubic-bezier(0.3, 1.6, 0.5, 1)" });
}

/* ----------------------------- Pointer details ---------------------------- */

document.addEventListener("pointerover", (e) => {
  const button = e.target.closest?.(".s-btn");
  if (!button || button.contains(e.relatedTarget)) return;
  const box = button.getBoundingClientRect();
  button.style.setProperty("--mx", `${e.clientX - box.left}px`);
  button.style.setProperty("--my", `${e.clientY - box.top}px`);
});

/* -------------------------------- Count up -------------------------------- */

/** <count-up value="82"></count-up> rolls to its value when it appears or changes. */
class CountUp extends HTMLElement {
  static observedAttributes = ["value"];
  shown = 0;
  attributeChangedCallback() {
    if (this.isConnected) this.roll();
  }
  connectedCallback() {
    this.roll();
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.frame);
  }
  roll() {
    const target = Number(this.getAttribute("value")) || 0;
    const decimals = Number.isInteger(target) ? 0 : 1;
    const from = this.shown;
    const started = performance.now();
    cancelAnimationFrame(this.frame);
    const step = (now) => {
      const t = calm.matches || document.hidden ? 1 : Math.min(1, (now - started) / 900);
      this.shown = from + (target - from) * (1 - (1 - t) ** 4);
      this.textContent = (t === 1 ? target : this.shown).toFixed(decimals);
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    if (document.hidden) step(started);
    else this.frame = requestAnimationFrame(step);
  }
}

/* ------------------------------- App switcher ----------------------------- */

const APPS = [["acadence", "Acadence"], ["codevanta", "Codevanta"], ["voca", "Voca AI"], ["resume", "Resume Lab"]];
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>';
const MOON = '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>';

/** <suite-dock app="voca" acadence="https://..."></suite-dock>. Add `tucked` on full-screen pages. */
class SuiteDock extends HTMLElement {
  connectedCallback() {
    if (!this.firstChild) this.build();
    this.refresh();
    let last = window.scrollY;
    this.onScroll = () => {
      const now = window.scrollY;
      if (Math.abs(now - last) < 8) return;
      const atEnd = now + window.innerHeight > root.scrollHeight - 60;
      this.classList.toggle("away", now > last && !atEnd);
      last = now;
    };
    this.onTheme = () => this.refresh();
    window.addEventListener("scroll", this.onScroll, { passive: true });
    window.addEventListener("suite-theme", this.onTheme);
  }
  disconnectedCallback() {
    window.removeEventListener("scroll", this.onScroll);
    window.removeEventListener("suite-theme", this.onTheme);
  }
  build() {
    const here = this.getAttribute("app");
    // The other apps are opened through Acadence. Where it has no address yet, there is nothing to switch to.
    const apps = here === "acadence" || this.getAttribute("acadence") ? APPS : [];
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Your apps");
    nav.innerHTML =
      apps.map(([id, name]) => `<a data-app-link="${id}" aria-label="${name}" style="--c: var(--app-${id})" ${id === here ? 'aria-current="page"' : ""}>${name}</a>`).join("") +
      '<button type="button"></button>';
    this.append(nav);
    nav.querySelector("button").addEventListener("click", () => setTheme(getTheme() === "dark" ? "light" : "dark"));
    nav.addEventListener("click", async (e) => {
      const link = e.target.closest("a");
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      const box = link.getBoundingClientRect();
      const cover = await cells({
        mode: "cover",
        colours: [token(`--app-${link.dataset.appLink}`)],
        origin: { x: (box.left + box.width / 2) / window.innerWidth, y: (box.top + box.height / 2) / window.innerHeight },
      });
      // The browser's Back button can bring this page back as it was
      window.addEventListener("pageshow", (back) => back.persisted && cover?.remove(), { once: true });
      window.location.href = link.href;
    });
  }
  refresh() {
    const theme = getTheme();
    const base = (this.getAttribute("acadence") || "").replace(/\/+$/, "");
    const here = this.getAttribute("app");
    const button = this.querySelector("button");
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${theme === "dark" ? SUN : MOON}</svg>`;
    button.setAttribute("aria-label", theme === "dark" ? "Use the light theme" : "Use the dark theme");
    // Acadence signs people in on the way to the other apps.
    for (const link of this.querySelectorAll("a")) {
      const id = link.dataset.appLink;
      link.href = id === "acadence" ? `${base}/dashboard?theme=${theme}` : id === here ? "/dashboard" : `${base}/open/${id}?theme=${theme}`;
    }
  }
}

/* --------------------------------- Signal --------------------------------- */

const SIDE = 9;
const picture = (rows) => rows.trim().split(/\s+/).map((row) => [...row].map((c) => (c === "#" ? 1 : 0)));
const PICTURES = {
  acadence: picture("......... ......### ......#.. ......#.. ..#####.. ..#...... ..#...... ###...... ........."),
  codevanta: picture("......... ......... ..#...#.. .#.....#. #.......# .#.....#. ..#...#.. ......... ........."),
  voca: picture("....#.... ...###... ...###... .#.###.#. .#.###.#. .#..#..#. ..#####.. ....#.... ...###..."),
  resume: picture(".######.. .#....##. .#.....#. .#.###.#. .#.....#. .#.###.#. .#.....#. .#######. ........."),
  happy: picture("......... ........# .......## ......##. #....##.. ##..##... .####.... ..##..... ........."),
  sad: picture("......... .#.....#. ..#...#.. ...#.#... ....#.... ...#.#... ..#...#.. .#.....#. ........."),
};
const middle = (SIDE - 1) / 2;

/** How bright a cell is (0 to 1) at a moment, for each state. */
const STATES = {
  idle: (x, y, t, el) => PICTURES[el.app][y][x] * (0.8 + 0.2 * Math.max(0, Math.cos((x + y) * 0.45 - t * 1.6))),
  think: (x, y, t) => Math.max(0, Math.cos((Math.abs(x - middle) + Math.abs(y - middle)) * 0.95 - t * 6.5)) ** 2,
  happy: (x, y, t) => PICTURES.happy[y][x] * Math.min(1, Math.max(0, t * 14 - x)),
  sad: (x, y, t) => PICTURES.sad[y][x] * Math.min(1, Math.max(0, t * 14 - y)),
  listen: (x, y, t, el) => (Math.abs(y - middle) <= 0.4 + el.loud * 4.6 * (0.55 + 0.45 * Math.sin(x * 1.9 + t * 9)) ? 1 : 0),
  talk: (x, y, t) => (Math.abs(y - middle) <= 0.5 + 2.6 * Math.abs(Math.sin(x * 0.9 + t * 5) * Math.sin(x * 0.35 - t * 2.1)) ? 1 : 0),
};

/** <suite-signal mood="think"></suite-signal>. Moods: idle, think, happy, sad, listen, talk. Set `.level` (0 to 1) while listening. */
class SuiteSignal extends HTMLElement {
  static observedAttributes = ["mood"];
  loud = 0;

  connectedCallback() {
    this.app = PICTURES[root.dataset.app] ? root.dataset.app : "acadence";
    if (!this.canvas) this.append((this.canvas = document.createElement("canvas")));
    this.since = performance.now();
    this.recolour = () => {
      this.on = token(this.getAttribute("mood") === "sad" ? "--s-bad" : "--s-accent", this);
      this.off = token("--s-raised", this);
      this.paint(performance.now());
    };
    this.point = (e) => {
      const box = this.canvas.getBoundingClientRect();
      this.near = { x: ((e.clientX - box.left) / box.width) * SIDE - 0.5, y: ((e.clientY - box.top) / box.height) * SIDE - 0.5 };
    };
    this.recolour();
    window.addEventListener("suite-theme", this.recolour);
    window.addEventListener("pointermove", this.point, { passive: true });
    this.watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(this.frame);
      if (entry.isIntersecting) this.run();
    });
    this.watcher.observe(this);
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.frame);
    this.watcher.disconnect();
    window.removeEventListener("suite-theme", this.recolour);
    window.removeEventListener("pointermove", this.point);
  }
  attributeChangedCallback() {
    this.since = performance.now();
    if (this.canvas) this.recolour();
  }
  set level(value) {
    this.loud += (Math.max(0, Math.min(1, value)) - this.loud) * 0.4;
  }
  run() {
    const step = (now) => {
      this.paint(now);
      if (!calm.matches) this.frame = requestAnimationFrame(step);
    };
    step(performance.now());
  }
  paint(now) {
    const size = Math.round(this.clientWidth * sharp());
    if (!size) return;
    if (this.canvas.width !== size) Object.assign(this.canvas, { width: size, height: size });
    const ctx = this.canvas.getContext("2d");
    const bright = STATES[this.getAttribute("mood")] || STATES.idle;
    const t = calm.matches ? 9 : (now - this.since) / 1000;
    const step = size / SIDE;
    ctx.clearRect(0, 0, size, size);
    for (let y = 0; y < SIDE; y++) {
      for (let x = 0; x < SIDE; x++) {
        const value = Math.max(0, Math.min(1, bright(x, y, t, this)));
        // Cells swell as the pointer passes over them
        const touch = this.near ? Math.max(0, 1 - Math.hypot(x - this.near.x, y - this.near.y) / 2.6) : 0;
        const side = step * (0.62 + value * 0.2 + touch * 0.18);
        const place = (n) => n * step + (step - side) / 2;
        ctx.globalAlpha = 1;
        ctx.fillStyle = this.off;
        ctx.fillRect(place(x), place(y), side, side);
        ctx.globalAlpha = Math.max(value, touch * 0.55);
        ctx.fillStyle = this.on;
        ctx.fillRect(place(x), place(y), side, side);
      }
    }
  }
}

/* ---------------------------------- Waits --------------------------------- */

const MAZE = { cols: 25, rows: 9, walls: 0.27, perCell: 9, route: 420, rest: 520 };

/** <suite-loader></suite-loader> searches one maze after another until the wait is over. */
class SuiteLoader extends HTMLElement {
  connectedCallback() {
    if (!this.canvas) this.append((this.canvas = document.createElement("canvas")));
    this.recolour = () => {
      this.colours = { cell: token("--s-raised", this), wall: token("--s-line", this), on: token("--s-accent", this) };
      if (calm.matches && this.maze) this.paint(Infinity);
    };
    this.recolour();
    window.addEventListener("suite-theme", this.recolour);
    this.next();
    const step = (now) => {
      const time = now - this.since;
      this.paint(time);
      if (time > this.maze.order.length * MAZE.perCell + MAZE.route + MAZE.rest) this.next();
      this.frame = requestAnimationFrame(step);
    };
    if (calm.matches) this.paint(Infinity);
    else this.frame = requestAnimationFrame(step);
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.frame);
    window.removeEventListener("suite-theme", this.recolour);
  }
  next() {
    const { cols, rows } = MAZE;
    const start = Math.floor(rows / 2) * cols + 1;
    const goal = Math.floor(rows / 2) * cols + cols - 2;
    let found;
    do {
      const walls = Array.from({ length: cols * rows }, (_, i) => i !== start && i !== goal && Math.random() < MAZE.walls);
      const from = new Map([[start, null]]);
      const order = [];
      const queue = [start];
      while (queue.length) {
        const cell = queue.shift();
        order.push(cell);
        if (cell === goal) break;
        const x = cell % cols;
        for (const n of [x < cols - 1 && cell + 1, cell - cols, cell + cols, x > 0 && cell - 1]) {
          if (n === false || n < 0 || n >= cols * rows || walls[n] || from.has(n)) continue;
          from.set(n, cell);
          queue.push(n);
        }
      }
      if (!from.has(goal)) continue; // no way through: try other walls
      const path = [];
      for (let at = goal; at !== null; at = from.get(at)) path.unshift(at);
      found = { walls, order, path };
    } while (!found);
    this.maze = found;
    this.since = performance.now();
  }
  paint(time) {
    const { cols, rows } = MAZE;
    const width = Math.round(this.clientWidth * sharp());
    if (!width) return;
    const size = width / cols;
    if (this.canvas.width !== width) Object.assign(this.canvas, { width, height: Math.round(size * rows) });
    const ctx = this.canvas.getContext("2d");
    const { walls, order, path } = this.maze;
    ctx.clearRect(0, 0, width, size * rows);
    const cell = (i, colour, alpha, grow = 1) => {
      const side = (size - 2) * grow;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = colour;
      ctx.fillRect((i % cols) * size + (size - side) / 2, Math.floor(i / cols) * size + (size - side) / 2, side, side);
    };
    walls.forEach((wall, i) => cell(i, wall ? this.colours.wall : this.colours.cell, 1));
    order.forEach((i, n) => {
      const age = time - n * MAZE.perCell;
      if (age > 0) cell(i, this.colours.on, 0.28 + 0.4 * Math.max(0, 1 - age / 260), Math.min(1, age / 120));
    });
    const drawn = (time - order.length * MAZE.perCell) / MAZE.route;
    path.forEach((i, n) => {
      if (n / path.length < drawn) cell(i, this.colours.on, 1);
    });
    ctx.globalAlpha = 1;
  }
}

for (const [name, element] of [["count-up", CountUp], ["suite-dock", SuiteDock], ["suite-signal", SuiteSignal], ["suite-loader", SuiteLoader]]) {
  if (!customElements.get(name)) customElements.define(name, element);
}
