// Acadence suite: the behaviour shared by every app.
// Edit this file in acadence-suite/shared, then run `node sync-ui.mjs`.

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;

/* ---------------------------------- Theme --------------------------------- */

const THEME_KEY = "suite-theme";

export const getTheme = () => root.dataset.theme || "dark";

export function setTheme(theme) {
  if (root.dataset.theme && root.dataset.theme !== theme) {
    root.classList.add("theme-fade");
    setTimeout(() => root.classList.remove("theme-fade"), 400);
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
}

/* -------------------------------- Celebrate ------------------------------- */

const COLOURS = ["#ffc53d", "#3ddbc0", "#ff7f6e", "#74b9ff", "#f3f1fa"];

/** Throws confetti from a point (0 to 1 across the screen), or from both lower corners. */
export function celebrate(origin) {
  if (calm.matches) return;
  const canvas = Object.assign(document.createElement("canvas"), { width: window.innerWidth, height: window.innerHeight });
  canvas.style.cssText = "position:fixed;inset:0;z-index:999;pointer-events:none";
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  const sources = origin ? [[origin.x, origin.y, 0]] : [[0, 0.85, 1], [1, 0.85, -1]];
  const pieces = sources.flatMap(([x, y, push]) =>
    Array.from({ length: origin ? 70 : 80 }, () => ({
      x: x * canvas.width,
      y: y * canvas.height,
      vx: push ? push * (3 + Math.random() * 11) : (Math.random() - 0.5) * 16,
      vy: -(7 + Math.random() * 13),
      size: 6 + Math.random() * 8,
      spin: Math.random() * 6,
      turn: (Math.random() - 0.5) * 0.35,
      round: Math.random() < 0.35,
      colour: COLOURS[Math.floor(Math.random() * COLOURS.length)],
    }))
  );
  const started = performance.now();
  const frame = (now) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.vy += 0.42;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.spin += p.turn;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.fillStyle = p.colour;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, 7);
        ctx.fill();
      } else ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (now - started < 3200) requestAnimationFrame(frame);
    else canvas.remove();
  };
  requestAnimationFrame(frame);
}

/* ------------------------------ Tilting cards ----------------------------- */

document.addEventListener("pointermove", (e) => {
  if (calm.matches || e.pointerType === "touch") return;
  const card = e.target.closest?.("[data-tilt]");
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * 14}deg`);
  card.style.setProperty("--rx", `${(0.5 - (e.clientY - box.top) / box.height) * 14}deg`);
});
document.addEventListener("pointerout", (e) => {
  const card = e.target.closest?.("[data-tilt]");
  if (card && !card.contains(e.relatedTarget)) {
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  }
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

/* ---------------------------------- Dock ---------------------------------- */

const APPS = [
  { id: "acadence", name: "Acadence", icon: '<path d="M12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.5"/>' },
  { id: "codevanta", name: "Codevanta", icon: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15"/>' },
  { id: "voca", name: "Voca AI", icon: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>' },
  { id: "resume", name: "Resume Lab", icon: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>' },
];
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>';
const MOON = '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>';
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;

/** <suite-dock app="voca" acadence="https://..."></suite-dock>. Add `tucked` on full-screen pages. */
class SuiteDock extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;
    const base = (this.getAttribute("acadence") || "").replace(/\/+$/, "");
    const here = this.getAttribute("app");
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Your apps");
    nav.innerHTML =
      APPS.map(({ id, name, icon }) => {
        const current = id === here;
        return `<a data-app-link="${id}" data-name="${name}" aria-label="${name}" style="--c: var(--app-${id})" ${current ? 'aria-current="page"' : ""}>${svg(icon)}</a>`;
      }).join("") + `<button type="button" data-name="Light or dark" aria-label="Switch between light and dark">${svg(MOON)}</button>`;
    this.append(nav);

    const themeButton = nav.querySelector("button");
    const refresh = () => {
      const theme = getTheme();
      themeButton.innerHTML = svg(theme === "dark" ? SUN : MOON);
      // Acadence signs people in on the way to the other apps.
      for (const link of nav.querySelectorAll("a")) {
        const id = link.dataset.appLink;
        link.href = id === "acadence" ? `${base}/dashboard?theme=${theme}` : id === here ? "/dashboard" : `${base}/open/${id}?theme=${theme}`;
      }
    };
    refresh();
    themeButton.addEventListener("click", () => setTheme(getTheme() === "dark" ? "light" : "dark"));
    this.onTheme = refresh;
    window.addEventListener("suite-theme", refresh);

    // Icons swell as the pointer comes near, like piano keys
    const items = [...nav.children];
    nav.addEventListener("pointermove", (e) => {
      if (calm.matches || e.pointerType === "touch") return;
      for (const item of items) {
        const centre = item.offsetLeft + nav.offsetLeft + item.offsetWidth / 2 + this.getBoundingClientRect().left;
        item.style.setProperty("--lift", Math.max(0, 1 - Math.abs(e.clientX - centre) / 110).toFixed(3));
      }
    });
    nav.addEventListener("pointerleave", () => items.forEach((item) => item.style.setProperty("--lift", 0)));
  }
  disconnectedCallback() {
    window.removeEventListener("suite-theme", this.onTheme);
  }
}

/* ----------------------------------- Ace ---------------------------------- */

const MOUTHS = {
  idle: "M48 85Q60 93 72 85",
  happy: "M46 82Q60 104 74 82Z",
  sad: "M49 91Q60 82 71 91",
  think: "M53 88L67 85",
  listen: "M57 87a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  talk: "M49 82Q60 100 71 82Z",
};

/** <ace-buddy mood="think" say="Hmm..."></ace-buddy>. Set `.level` (0 to 1) while listening. */
class AceBuddy extends HTMLElement {
  static observedAttributes = ["mood", "say"];

  connectedCallback() {
    if (!this.firstChild) {
      this.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true">
        <g class="body"><path d="M60 26C88 26 103 44 103 69C103 95 85 107 60 107C35 107 17 95 17 69C17 44 32 26 60 26Z"/><path class="shade" d="M22 84C29 101 43 107 60 107C77 107 91 101 98 84C88 95 76 98 60 98C44 98 32 95 22 84Z"/></g>
        <g class="lid"><ellipse class="eye" cx="44" cy="64" rx="10.5" ry="12.5"/><ellipse class="eye" cx="76" cy="64" rx="10.5" ry="12.5"/><g class="pupils"><circle class="pupil" cx="44" cy="64" r="5.5"/><circle class="pupil" cx="76" cy="64" r="5.5"/></g></g>
        <path class="happy-eyes" d="M35 67Q44 55 53 67M67 67Q76 55 85 67"/>
        <path class="mouth"/>
        <g class="cap"><path d="M38 28v11c0 7 44 7 44 0V28L60 38z"/><path d="M60 8 102 24 60 40 18 24z"/><path class="tassel" d="M60 23 93 27v19"/></g>
      </svg>`;
    }
    this.draw();
    this.follow = (e) => {
      if (calm.matches || this.getAttribute("mood") === "think") return;
      const box = this.getBoundingClientRect();
      const x = e.clientX - (box.left + box.width / 2);
      const y = e.clientY - (box.top + box.height * 0.53);
      const reach = Math.min(1, Math.hypot(x, y) / 160) * 5;
      const angle = Math.atan2(y, x);
      this.look(Math.cos(angle) * reach, Math.sin(angle) * reach);
    };
    this.poke = () => {
      this.classList.remove("poke");
      void this.offsetWidth; // restarts the animation
      this.classList.add("poke");
    };
    window.addEventListener("pointermove", this.follow, { passive: true });
    this.addEventListener("pointerdown", this.poke);
  }
  disconnectedCallback() {
    window.removeEventListener("pointermove", this.follow);
    this.removeEventListener("pointerdown", this.poke);
  }
  attributeChangedCallback() {
    if (this.firstChild) this.draw();
  }
  look(x, y) {
    this.querySelector(".pupils").setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  }
  set level(value) {
    this.style.setProperty("--level", Math.max(0, Math.min(1, value)).toFixed(2));
  }
  draw() {
    const mood = this.getAttribute("mood") || "idle";
    this.querySelector(".mouth").setAttribute("d", MOUTHS[mood] || MOUTHS.idle);
    if (mood === "think") this.look(3, -5);
    this.querySelector(".bubble")?.remove();
    const say = this.getAttribute("say");
    if (say) this.append(Object.assign(document.createElement("span"), { className: "bubble", textContent: say }));
  }
}

for (const [name, element] of [["count-up", CountUp], ["suite-dock", SuiteDock], ["ace-buddy", AceBuddy]]) {
  if (!customElements.get(name)) customElements.define(name, element);
}
