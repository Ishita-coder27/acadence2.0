import { Link } from "react-router-dom";
import AppTask from "./AppTask";
import { useApi } from "../hooks/useApi";
import { usePlan } from "../hooks/usePlan";

/** The top of the dashboard: what to do today, from the study plan and the flashcards. */
export default function TodayCard() {
  const { plan, tick } = usePlan();
  const { data: cards } = useApi("/flashcards");
  if (plan === undefined) return null;

  const today = plan?.days.find((d) => d.day === plan.today);
  const reviewLink = cards?.dueCount > 0 && (
    <Link to="/dashboard/cards">{cards.dueCount} {cards.dueCount === 1 ? "flashcard is" : "flashcards are"} ready to review</Link>
  );

  if (!plan || plan.finished) {
    return (
      <section className="today-card">
        <div>
          <h2>Got an exam or interview coming up?</h2>
          <p className="s-muted">Get a plan with something to do each day until then.</p>
          {reviewLink}
        </div>
        <Link className="s-btn" to="/dashboard/plan">Make a plan</Link>
      </section>
    );
  }

  return (
    <section className="today-card">
      <div className="today-tasks">
        <h2>
          {plan.daysLeft === 0 ? "Today is the day" : plan.daysLeft === 1 ? "1 day to go" : `${plan.daysLeft} days to go`}
          <Link to="/dashboard/plan">See the plan</Link>
        </h2>
        {today
          ? <ul className="plan-tasks">{today.tasks.map((task) => <AppTask key={task._id} task={task} topics={plan.topics} onTick={tick} />)}</ul>
          : <p className="s-muted">{plan.daysLeft === 0 ? "You've prepared for this. Good luck!" : "Nothing planned today. Enjoy the break."}</p>}
        {!today?.tasks.some((t) => t.kind === "cards") && reviewLink}
      </div>
    </section>
  );
}
