import { useMemo, useState } from "react";
import { format } from "../lib/days";

const WEEKS = 18;
const DAY_MS = 24 * 60 * 60 * 1000;
const LEVELS = [1, 15, 40, 80]; // points in a day for each shade
const pad = (n) => String(n).padStart(2, "0");
const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** The last weeks as cells, one per day, darker for busier days. They fill in as a wave. */
export default function ActivityGrid({ activityLog = [] }) {
  const [shown, setShown] = useState(null);

  const days = useMemo(() => {
    const byDay = new Map(activityLog.map((log) => [keyOf(new Date(log.date)), log]));
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const sinceMonday = (today.getDay() + 6) % 7;
    return Array.from({ length: (WEEKS - 1) * 7 + sinceMonday + 1 }, (_, i) => {
      const date = new Date(today.getTime() - ((WEEKS - 1) * 7 + sinceMonday - i) * DAY_MS);
      const key = keyOf(date);
      const { points = 0, lessonsCompleted = 0, cardsReviewed = 0 } = byDay.get(key) || {};
      const active = points || lessonsCompleted || cardsReviewed;
      return { key, points, lessonsCompleted, cardsReviewed, level: active ? Math.max(1, LEVELS.filter((n) => points >= n).length) : 0 };
    });
  }, [activityLog]);

  const day = days.find((d) => d.key === shown) || days.at(-1);
  const count = (n, word) => n > 0 && `${n} ${word}${n === 1 ? "" : "s"}`;
  const did = [count(day.points, "point"), count(day.lessonsCompleted, "lesson"), count(day.cardsReviewed, "card")].filter(Boolean).join(", ");

  return (
    <div className="activity">
      <div className="activity-cells" role="img" aria-label={`You studied on ${days.filter((d) => d.level).length} of the last ${days.length} days`} onPointerLeave={() => setShown(null)}>
        {days.map(({ key, level }, i) => (
          <span
            key={key}
            data-level={level}
            className={key === day.key ? "now" : ""}
            style={{ "--wait": `${(Math.floor(i / 7) + (i % 7)) * 22}ms` }}
            onPointerEnter={() => setShown(key)}
          />
        ))}
      </div>
      <p><strong>{day === days.at(-1) ? "Today" : format(day.key, { weekday: "short", day: "numeric", month: "short" })}</strong> {did || "Nothing yet"}</p>
    </div>
  );
}
