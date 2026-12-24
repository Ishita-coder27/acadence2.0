import { useEffect, useRef, useState } from "react";

/* Learn: pick a topic, see the lessons */
const COURSES = {
  "Deadlocks": ["When threads wait forever", "The four conditions", "Avoiding them with lock order"],
  "Database indexes": ["What a B+ tree looks like", "Which queries an index helps", "When an index slows you down"],
  "TCP handshake": ["Why two sides must agree", "SYN, SYN-ACK, ACK", "Closing a connection"],
};

export function CourseDemo({ onMake }) {
  const [topic, setTopic] = useState("Deadlocks");
  return (
    <div className="demo">
      <div className="segments" role="group" aria-label="Topic">
        {Object.keys(COURSES).map((name) => <button key={name} type="button" aria-pressed={name === topic} onClick={() => setTopic(name)}>{name}</button>)}
      </div>
      <ol className="demo-lessons s-stagger" key={topic}>
        {COURSES[topic].map((lesson) => <li key={lesson}>{lesson}</li>)}
        <li>Quiz on {topic.toLowerCase().replace("tcp", "TCP")}</li>
      </ol>
      <button type="button" className="s-btn quiet small" onClick={() => onMake(topic)}>Make this course</button>
    </div>
  );
}

/* Solve: step through a binary search */
const NUMBERS = [3, 8, 12, 17, 21, 26, 34, 39, 45, 52, 58, 63, 71];
const STEP_MS = 850;

function trace(target) {
  const steps = [];
  for (let low = 0, high = NUMBERS.length - 1; low <= high; ) {
    const mid = (low + high) >> 1;
    const found = NUMBERS[mid] === target;
    steps.push({ low, high, mid, found, line: found ? 3 : NUMBERS[mid] < target ? 4 : 5 });
    if (found) break;
    if (NUMBERS[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return steps;
}
const CODE = ["while low <= high:", "  mid = (low + high) // 2", "  if nums[mid] == target: return mid", "  if nums[mid] < target: low = mid + 1", "  else: high = mid - 1"];

export function SearchDemo() {
  const [target, setTarget] = useState(52);
  const [at, setAt] = useState(0);
  const steps = trace(target);
  const step = steps[Math.min(at, steps.length - 1)];

  useEffect(() => {
    if (at >= steps.length - 1) return;
    const timer = setTimeout(() => setAt(at + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [at, steps.length]);

  return (
    <div className="demo">
      <div className="demo-array" role="group" aria-label="Pick a number to search for">
        {NUMBERS.map((n, i) => (
          <button
            key={n}
            type="button"
            aria-pressed={n === target}
            className={[i < step.low || i > step.high ? "out" : "", i === step.mid ? (step.found ? "found" : "mid") : ""].join(" ")}
            onClick={() => { setTarget(n); setAt(0); }}
          >
            {n}
          </button>
        ))}
      </div>
      <pre className="demo-code"><code>{CODE.map((line, i) => <span key={line} className={i + 1 === step.line ? "now" : ""}>{line}{"\n"}</span>)}</code></pre>
      <p aria-live="polite">{step.found ? `Found ${target} in ${steps.length} ${steps.length === 1 ? "step" : "steps"}. Pick another number.` : `low ${step.low}, high ${step.high}, mid ${step.mid}`}</p>
    </div>
  );
}

/* Speak: a voice that answers to the pointer */
const BARS = 56;

export function VoiceDemo() {
  const bars = useRef(null);
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = [...bars.current.children];
    let near = null;
    let frame;
    const draw = (now) => {
      items.forEach((bar, i) => {
        const speech = Math.abs(Math.sin(i * 0.55 + now / 420) * Math.sin(i * 0.17 - now / 900));
        const touch = near === null ? 0 : Math.max(0, 1 - Math.abs(i / BARS - near) * 7);
        bar.style.transform = `scaleY(${(0.08 + speech * 0.5 + touch * 0.45).toFixed(3)})`;
      });
      if (!calm) frame = requestAnimationFrame(draw);
    };
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) draw(performance.now());
    });
    watcher.observe(bars.current);
    const area = bars.current;
    const move = (e) => {
      const box = area.getBoundingClientRect();
      near = (e.clientX - box.left) / box.width;
    };
    const leave = () => {
      near = null;
    };
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div className="demo">
      <p className="demo-quote">"Tell me about a time you fixed a bug under pressure."</p>
      <div className="demo-voice" ref={bars} aria-hidden="true">{Array.from({ length: BARS }, (_, i) => <span key={i} />)}</div>
      <dl className="demo-facts">
        <div><dt>Pace</dt><dd>142 words a minute</dd></div>
        <div><dt>Filler words</dt><dd>3</dd></div>
        <div><dt>Follow-up</dt><dd>"How did you test the fix?"</dd></div>
      </dl>
    </div>
  );
}

/* Apply: a resume line as a diff */
const LINES = [
  ["Worked on the backend of the college fest website", "Built the REST API for a college fest site that handled 1,200 sign-ups"],
  ["Made a chat app using WebSockets", "Built a WebSocket chat app that reconnects and keeps message order"],
  ["Good knowledge of DSA", "Solved 300 problems across 12 topics, mostly graphs and dynamic programming"],
];

export function ResumeDemo() {
  const [shown, setShown] = useState(0);
  const [before, after] = LINES[shown];
  return (
    <div className="demo">
      <div className="demo-diff" key={shown} aria-live="polite">
        <p className="minus"><span className="s-sr">Before: </span>{before}</p>
        <p className="plus"><span className="s-sr">After: </span>{after}</p>
      </div>
      <button type="button" className="s-btn quiet small" onClick={() => setShown((shown + 1) % LINES.length)}>Show another line</button>
    </div>
  );
}
