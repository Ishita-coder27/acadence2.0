import { useEffect, useRef, useState } from "react";

const TOPICS = [
  ["React", "acadence"], ["Graphs", "codevanta"], ["Public speaking", "voca"], ["SQL", "resume"], ["Python", "acadence"],
  ["System design", "voca"], ["Docker", "resume"], ["Dynamic programming", "codevanta"], ["Statistics", "acadence"],
  ["Negotiation", "voca"], ["Machine learning", "codevanta"], ["Excel", "resume"], ["TypeScript", "acadence"], ["Figma", "voca"],
];
const CLICK_DISTANCE = 6;
const STEP_MS = 1000 / 60;

/** Topics that drop in, pile up around Ace, and can be thrown about. Pressing one picks it. */
export default function TopicPlayground({ onPick }) {
  const box = useRef(null);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    if (still) return;
    let stopped = false;
    let cleanUp = () => {};

    import("matter-js").then(({ default: Matter }) => {
      if (stopped) return;
      const { Bodies, Body, Composite, Constraint, Engine } = Matter;
      const area = box.current;
      const chips = [...area.querySelectorAll(".play-chip")];
      const engine = Engine.create({ enableSleeping: true });
      let walls = [];

      const build = () => {
        Composite.remove(engine.world, walls);
        const { clientWidth: w, clientHeight: h } = area;
        const fixed = { isStatic: true, restitution: 0.4 };
        walls = [
          Bodies.rectangle(w / 2, h + 30, w * 3, 60, fixed),
          Bodies.rectangle(-30, h / 2, 60, h * 4, fixed),
          Bodies.rectangle(w + 30, h / 2, 60, h * 4, fixed),
          Bodies.circle(w / 2, h - 70, 74, { ...fixed, restitution: 0.9 }), // Ace
        ];
        Composite.add(engine.world, walls);
      };
      build();

      const items = chips.map((el, i) => {
        const [w, h] = [el.offsetWidth, el.offsetHeight];
        const body = Bodies.rectangle(
          60 + Math.random() * Math.max(1, area.clientWidth - 120), -40 - i * 55, w, h,
          { chamfer: { radius: h / 2 - 1 }, restitution: 0.45, friction: 0.25, angle: (Math.random() - 0.5) * 0.9 }
        );
        return { el, body, w, h };
      });
      Composite.add(engine.world, items.map((item) => item.body));

      // Dragging: hold a chip on a springy string
      let held = null;
      const point = (e) => {
        const r = area.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      const grab = (e) => {
        const item = items.find((x) => x.el === e.currentTarget);
        const at = point(e);
        item.el.setPointerCapture(e.pointerId);
        Matter.Sleeping.set(item.body, false);
        const string = Constraint.create({
          pointA: at, bodyB: item.body, length: 0, stiffness: 0.12, damping: 0.1,
          pointB: { x: at.x - item.body.position.x, y: at.y - item.body.position.y },
        });
        Composite.add(engine.world, string);
        held = { item, string, from: at, moved: false };
      };
      const drag = (e) => {
        if (!held) return;
        const at = point(e);
        held.string.pointA = at;
        if (Math.hypot(at.x - held.from.x, at.y - held.from.y) > CLICK_DISTANCE) held.moved = true;
      };
      const release = () => {
        if (!held) return;
        Composite.remove(engine.world, held.string);
        held.item.el.dataset.moved = held.moved ? "yes" : "";
        for (const { body } of items) Matter.Sleeping.set(body, false);
        held = null;
      };
      for (const { el } of items) {
        el.addEventListener("pointerdown", grab);
        el.addEventListener("pointermove", drag);
        el.addEventListener("pointerup", release);
        el.addEventListener("pointercancel", release);
      }

      let frame;
      let last = 0;
      const draw = (now = performance.now()) => {
        // Keeps real time, so topics fall just as fast on slow screens
        const steps = last ? Math.min(30, Math.max(1, Math.round((now - last) / STEP_MS))) : 1;
        last = now;
        for (let i = 0; i < steps; i++) Engine.update(engine, STEP_MS);
        for (const { el, body, w, h } of items) {
          // Anything thrown out of the box drops back in
          if (body.position.y > area.clientHeight + 200) Body.setPosition(body, { x: area.clientWidth / 2, y: -40 });
          el.style.transform = `translate(${body.position.x - w / 2}px, ${body.position.y - h / 2}px) rotate(${body.angle}rad)`;
          el.style.visibility = "visible";
        }
        frame = requestAnimationFrame(draw);
      };
      // Rests while it's off screen
      const watcher = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        last = 0;
        if (entry.isIntersecting) draw();
      });
      watcher.observe(area);
      window.addEventListener("resize", build);

      cleanUp = () => {
        cancelAnimationFrame(frame);
        watcher.disconnect();
        window.removeEventListener("resize", build);
        for (const { el } of items) {
          el.removeEventListener("pointerdown", grab);
          el.removeEventListener("pointermove", drag);
          el.removeEventListener("pointerup", release);
          el.removeEventListener("pointercancel", release);
        }
        Engine.clear(engine);
      };
    });

    return () => {
      stopped = true;
      cleanUp();
    };
  }, [still]);

  return (
    <div className={`playground${still ? " still" : ""}`} ref={box}>
      {TOPICS.map(([topic, app]) => (
        <button
          key={topic}
          type="button"
          className="play-chip"
          style={{ "--c": `var(--app-${app})` }}
          onClick={(e) => {
            if (e.currentTarget.dataset.moved !== "yes") pick.current(topic);
          }}
        >
          {topic}
        </button>
      ))}
      <ace-buddy style={{ "--size": "150px" }} aria-hidden="true" />
    </div>
  );
}
