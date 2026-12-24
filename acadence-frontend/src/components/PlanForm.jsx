import { useState } from "react";
import { FaBriefcase, FaGraduationCap } from "react-icons/fa";
import { api, messageOf } from "../lib/api";
import { dayFromNow } from "../lib/days";

const KINDS = [
  { id: "interview", icon: FaBriefcase, title: "An interview", example: "e.g. Junior backend developer at a bank" },
  { id: "exam", icon: FaGraduationCap, title: "An exam", example: "e.g. Database systems final, 3rd semester" },
];
const TIMES = [[20, "20 min"], [40, "40 min"], [60, "1 hour"], [90, "1½ hours"], [120, "2 hours"]];
const WEEKDAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];
const MAX_DAYS = 180;

/** Asks what the plan is for and makes it. `old` fills the form in when changing a plan. */
export default function PlanForm({ old, onMade, onCancel }) {
  const [kind, setKind] = useState(old?.kind || "interview");
  const [goal, setGoal] = useState(old?.goal || "");
  const [date, setDate] = useState(old && !old.finished ? old.date : dayFromNow(14));
  const [focus, setFocus] = useState((old?.topics || []).map((t) => t.name).join(", ").slice(0, 500));
  const [minutes, setMinutes] = useState(old?.minutes || 60);
  const [weekdays, setWeekdays] = useState(old?.weekdays || WEEKDAYS.map(([id]) => id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const toggleDay = (id) => setWeekdays((all) => (all.includes(id) ? all.filter((d) => d !== id) : [...all, id]));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      onMade(await api("post", "/plan", { kind, goal, date, focus, minutes, weekdays }));
    } catch (err) {
      setError(messageOf(err));
      setBusy(false);
    }
  };

  if (busy) {
    return (
      <div className="study-wait" role="status">
        <suite-loader aria-hidden="true" />
        <h2 className="s-display">Working out your days...</h2>
        <p className="s-muted">This takes a few seconds.</p>
      </div>
    );
  }

  return (
    <form className="plan-form" onSubmit={submit}>
      <fieldset>
        <legend>What are you getting ready for?</legend>
        <div className="pick-cards">
          {KINDS.map(({ id, icon: Icon, title }) => (
            <label key={id}>
              <input type="radio" name="kind" checked={kind === id} onChange={() => setKind(id)} />
              <span><Icon aria-hidden="true" /> {title}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Which one?
        <input className="field" value={goal} maxLength={200} required onChange={(e) => setGoal(e.target.value)} placeholder={KINDS.find((k) => k.id === kind).example} />
      </label>
      <label>
        When is it?
        <input className="field" type="date" value={date} min={dayFromNow(1)} max={dayFromNow(MAX_DAYS)} required onChange={(e) => setDate(e.target.value)} />
      </label>
      <label>
        Topics you're worried about (optional)
        <textarea className="field" rows={2} value={focus} maxLength={500} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. SQL joins, system design" />
      </label>
      <fieldset>
        <legend>How long can you study each day?</legend>
        <div className="pick-pills">
          {TIMES.map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="minutes" checked={minutes === value} onChange={() => setMinutes(value)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>On which days?</legend>
        <div className="pick-pills">
          {WEEKDAYS.map(([id, label]) => (
            <label key={id}>
              <input type="checkbox" checked={weekdays.includes(id)} onChange={() => toggleDay(id)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="study-error" role="alert">{error}</p>}
      <div className="study-actions">
        <button className="s-btn" disabled={!goal.trim() || !weekdays.length}>Make my plan</button>
        {onCancel && <button type="button" className="s-btn quiet" onClick={onCancel}>Keep my old plan</button>}
      </div>
    </form>
  );
}
