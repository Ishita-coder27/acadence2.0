import { Link } from "react-router-dom";
import { FaCheck } from "react-icons/fa";

/** Where a task of the study plan starts. */
function linkFor(task, topics) {
  const course = topics.find((t) => t.name === task.topic)?.courseId;
  switch (task.kind) {
    case "cards": return "/dashboard/cards";
    case "code": return "/open/codevanta?to=/sheet";
    case "talk": return "/open/voca?to=/interview";
    case "weak": return "/open/voca?to=/practice";
    case "resume": return "/open/resume";
    default:
      if (!course) return `/dashboard/allcourses?${new URLSearchParams({ topic: task.topic })}`;
      return task.kind === "lesson" ? `/course/${course}` : `/course/${course}/quiz`;
  }
}

const APP_NAMES = { acadence: "Acadence", codevanta: "Codevanta", voca: "Voca AI", resume: "Resume Lab" };

/** One task of the study plan, with a box to tick and a link that starts it. */
export default function AppTask({ task, topics, onTick }) {
  return (
    <li className={`plan-task${task.done ? " done" : ""}`} style={{ "--c": `var(--app-${task.app})` }}>
      <button type="button" className="plan-tick" role="checkbox" aria-checked={task.done} aria-label={task.title} onClick={() => onTick(task)}>
        <FaCheck aria-hidden="true" />
      </button>
      <span className="plan-task-text">
        <strong>{task.title}</strong>
        <small>{task.minutes} min in {APP_NAMES[task.app]}</small>
      </span>
      {!task.done && <Link className="s-btn quiet small" to={linkFor(task, topics)} aria-label={`Start: ${task.title}`}>Start</Link>}
    </li>
  );
}
