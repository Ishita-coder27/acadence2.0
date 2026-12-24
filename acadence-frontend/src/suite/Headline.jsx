import { useRef } from "react";

const REACH = 150; // pixels around the pointer in which letters widen

/** A title whose letters widen as they arrive, and again as the pointer passes. */
export default function Headline({ children }) {
  const line = useRef(null);
  const text = [children].flat().join("");
  let i = 0;

  const widen = (e) => {
    if (e.pointerType === "touch") return;
    for (const letter of line.current.querySelectorAll("i")) {
      const box = letter.getBoundingClientRect();
      const far = Math.hypot(e.clientX - (box.left + box.width / 2), e.clientY - (box.top + box.height / 2));
      letter.style.setProperty("--near", Math.max(0, 1 - far / REACH).toFixed(2));
    }
  };
  const settle = () => line.current.querySelectorAll("i").forEach((letter) => letter.style.setProperty("--near", 0));

  return (
    <span className="headline" key={text}>
      <span className="s-sr">{text}</span>
      <span ref={line} aria-hidden="true" onPointerMove={widen} onPointerLeave={settle}>
        {text.split(" ").map((word, w) => (
          <span key={w}>
            {w > 0 && " "}
            <span className="headline-word">{[...word].map((letter) => <i key={i} style={{ "--i": i++ }}>{letter}</i>)}</span>
          </span>
        ))}
      </span>
    </span>
  );
}
