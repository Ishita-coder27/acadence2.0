// The server sends days as "YYYY-MM-DD" in the learner's calendar.
const asDate = (day) => new Date(`${day}T12:00:00`);
const pad = (n) => String(n).padStart(2, "0");

export const format = (day, options) => asDate(day).toLocaleDateString(undefined, options);
export const longDay = (day) => format(day, { weekday: "long", day: "numeric", month: "long" });
export const shortDay = (day) => format(day, { weekday: "short", day: "numeric" });

/** Today plus `count` days, for date pickers. */
export function dayFromNow(count) {
  const date = new Date();
  date.setDate(date.getDate() + count);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "today", "tomorrow", "3 days", "2 weeks", "4 months" */
export function waitText(days) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 14) return `${days} days`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  return days < 350 ? `${Math.round(days / 30)} months` : "1 year";
}
