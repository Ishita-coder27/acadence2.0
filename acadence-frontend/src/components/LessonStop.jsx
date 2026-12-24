import { useRef } from "react";
import ReactMarkdown from "react-markdown";
import { FaCheck, FaChevronDown } from "react-icons/fa";
import { toMarkdown } from "../lib/lessonText";

const PARTS = {
  pre: ({ children }) => <pre className="lesson-code">{children}</pre>,
  code: ({ children }) => <code className="lesson-code">{children}</code>,
};

/** A lesson as a stop on the course's line. Finishing it colours the line to the next stop. */
export default function LessonStop({ lesson, number, done, open, onToggle, onFinish }) {
  const button = useRef(null);
  const body = `lesson-${lesson._id}`;
  return (
    <li className={`lesson${done ? " done" : ""}${open ? " open" : ""}`}>
      <span className="lesson-mark" aria-hidden="true">{done ? <FaCheck /> : number}</span>
      <button type="button" className="lesson-title" aria-expanded={open} aria-controls={body} onClick={onToggle}>
        <span>
          <strong>{lesson.title}</strong>
          <small>{lesson.duration || "30 minutes"}{done ? ", finished" : ", 5 points"}</small>
        </span>
        <FaChevronDown aria-hidden="true" />
      </button>
      {/* Always there, so it can glide open. `inert` keeps the keyboard out while it's closed. */}
      <div className="lesson-fold" id={body} inert={!open}>
        <div>
          <div className="lesson-text"><ReactMarkdown components={PARTS}>{toMarkdown(lesson.content)}</ReactMarkdown></div>
          {!done && <button type="button" className="s-btn" ref={button} onClick={() => onFinish(button.current)}>I've finished this lesson</button>}
        </div>
      </div>
    </li>
  );
}
