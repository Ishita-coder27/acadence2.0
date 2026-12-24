import Headline from "../suite/Headline";
import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import AppTask from "../components/AppTask";
import PlanForm from "../components/PlanForm";
import PlanRoad from "../components/PlanRoad";
import { usePlan } from "../hooks/usePlan";
import { api, messageOf } from "../lib/api";
import { longDay } from "../lib/days";

const countdown = ({ finished, daysLeft, kind }) =>
  finished ? `Your ${kind} is behind you` : daysLeft === 0 ? "Today is the day" : daysLeft === 1 ? "1 day to go" : `${daysLeft} days to go`;

export default function StudyPlan() {
  const { plan, setPlan, error, tick } = usePlan();
  const [changing, setChanging] = useState(false);
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);

  const made = (newPlan) => {
    if (!newPlan.aiHelped) toast("The AI was busy, so this plan uses your own topics.");
    setPlan(newPlan);
    setPicked(null);
    setChanging(false);
    window.scrollTo(0, 0);
  };

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setBusy(false);
    }
  };
  const catchUp = () => run(async () => {
    setPlan(await api("post", "/plan/replan"));
    setPicked(null);
    toast.success("Your days are rearranged from today.");
  });
  const remove = () => run(async () => {
    if (!window.confirm("Delete this plan? Your courses, cards and points stay.")) return;
    await api("delete", "/plan");
    setPlan(null);
  });

  if (error && !plan) return <p className="study study-error" role="alert">{error}</p>;
  if (plan === undefined) return <p className="study s-muted">Loading your plan...</p>;

  if (!plan || changing) {
    return (
      <div className="study">
        <header className="study-head">
          <suite-signal style={{ "--size": "76px" }} aria-hidden="true" />
          <div>
            <h1 className="s-display">{plan ? "Change your plan" : "Got a big day coming up?"}</h1>
            <p>Say when it is, and get something to do each day until then.</p>
          </div>
        </header>
        <PlanForm old={plan} onMade={made} onCancel={plan ? () => setChanging(false) : undefined} />
      </div>
    );
  }

  const next = plan.days.find((d) => d.day >= plan.today) || plan.days.at(-1);
  const shown = plan.days.find((d) => d.day === picked) || next;
  const minutes = shown?.tasks.reduce((sum, t) => sum + t.minutes, 0);

  return (
    <div className="study">
      <header className="study-head">
        <div>
          <h1 className="s-display"><Headline>{countdown(plan)}</Headline></h1>
          <p>{plan.goal}, {longDay(plan.date)}</p>
        </div>
      </header>

      <PlanRoad plan={plan} selected={shown?.day} onSelect={setPicked} />

      {plan.missed > 0 && !plan.finished && (
        <div className="study-note">
          <p><strong>{plan.missed} {plan.missed === 1 ? "task was" : "tasks were"} missed.</strong> That's fine. Spread what's left over the days you still have.</p>
          <button className="s-btn small" onClick={catchUp} disabled={busy}>Catch me up</button>
        </div>
      )}

      <div className="plan-columns">
        {shown && (
          <section aria-live="polite">
            <h2>{shown.day === plan.today ? "Today" : longDay(shown.day)}<small>{minutes} min</small></h2>
            <ul className="plan-tasks s-stagger" key={shown.day}>
              {shown.tasks.map((task) => <AppTask key={task._id} task={task} topics={plan.topics} onTick={tick} />)}
            </ul>
            <p className="s-muted">Most tasks tick themselves when you finish them in the app.</p>
          </section>
        )}
        <aside>
          <h2>What you'll cover</h2>
          <ul className="plan-topics">
            {plan.topics.filter((t) => !plan.leftOut.includes(t.name)).map(({ name, courseId, done, total }) => (
              <li key={name}>
                {courseId ? <Link to={`/course/${courseId}`}>{name}</Link> : <span>{name}</span>}
                <span className="s-meter" role="img" aria-label={total ? `${done} of ${total} lessons done` : "Not started"}>
                  <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                </span>
              </li>
            ))}
          </ul>
          {plan.leftOut.length > 0 && <p className="s-muted">There isn't time for: {plan.leftOut.join(", ")}.</p>}
          {plan.tip && <p className="plan-tip">{plan.tip}</p>}
          <div className="study-actions">
            <button className="s-btn quiet small" onClick={() => setChanging(true)}>{plan.finished ? "Make a new plan" : "Change plan"}</button>
            <button className="s-btn quiet small" onClick={remove} disabled={busy}>Delete</button>
          </div>
        </aside>
      </div>
    </div>
  );
}
