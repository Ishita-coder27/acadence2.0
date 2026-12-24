// Days are written as "YYYY-MM-DD" in the learner's own calendar, never as moments in time.
const DAY_MS = 24 * 60 * 60 * 1000;
const FORMAT = /^\d{4}-\d{2}-\d{2}$/;

/** Minutes as returned by the browser's Date#getTimezoneOffset (UTC = local + offset). */
export const cleanOffset = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && Math.abs(n) <= 14 * 60 ? Math.trunc(n) : 0;
};

export const offsetOf = (req) => cleanOffset(req.headers["x-timezone-offset"]);

/** Number of the calendar day in the learner's own timezone. */
export const dayNumber = (date, offset) => Math.floor((new Date(date).getTime() - offset * 60000) / DAY_MS);

const toDay = (number) => new Date(number * DAY_MS).toISOString().slice(0, 10);
const toNumber = (day) => Date.parse(`${day}T00:00:00Z`) / DAY_MS;

export const isDay = (value) =>
  typeof value === "string" && FORMAT.test(value) && !Number.isNaN(toNumber(value)) && toDay(toNumber(value)) === value;
export const todayFor = (offset, now = new Date()) => toDay(dayNumber(now, offset));
export const addDays = (day, count) => toDay(toNumber(day) + count);
export const daysBetween = (from, to) => toNumber(to) - toNumber(from);
/** 0 is Sunday, like Date#getDay. */
export const weekday = (day) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const mondayOf = (day) => addDays(day, -((weekday(day) + 6) % 7));
/** The moment a day starts for this learner. */
export const startOf = (day, offset) => new Date(toNumber(day) * DAY_MS + offset * 60000);

/**
 * The day an activity log entry stands for. An entry is its owner's midnight, which is at
 * 10:30 UTC or later for everyone east of London and earlier for everyone west of it, so
 * the day is clear without knowing where the owner lives.
 */
export const logDay = (date) => toDay(Math.floor((new Date(date).getTime() + 13.5 * 60 * 60 * 1000) / DAY_MS));
