import { cleanOffset, dayNumber } from "./days.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const EARLY_BIRD_BEFORE_HOUR = 9;
const EARLY_BIRD_MORNINGS = 3;

/**
 * Records learning activity for today (in the learner's timezone), awards
 * points and keeps the streak and Early Bird badge up to date. Caller saves.
 */
export function recordActivity(user, { points = 0, lessons = 0, cards = 0, tzOffset, now = new Date() }) {
  const offset = cleanOffset(tzOffset);
  const today = dayNumber(now, offset);
  const localMidnight = new Date(today * DAY_MS + offset * 60000);

  user.totalPoints = Math.max(0, (user.totalPoints || 0) + points);

  let entry = user.activityLog.find((log) => dayNumber(log.date, offset) === today);
  if (!entry) {
    user.activityLog.push({ date: localMidnight, lessonsCompleted: 0, points: 0 });
    entry = user.activityLog[user.activityLog.length - 1];

    const last = user.lastActivityDate ? dayNumber(user.lastActivityDate, offset) : null;
    if (last === today - 1) user.currentStreak += 1;
    else if (last !== today) user.currentStreak = 1;
    user.longestStreak = Math.max(user.longestStreak || 0, user.currentStreak);
    user.lastActivityDate = localMidnight;
  }

  entry.lessonsCompleted = Math.max(0, (entry.lessonsCompleted || 0) + lessons);
  entry.points = Math.max(0, (entry.points || 0) + points);
  entry.cardsReviewed = (entry.cardsReviewed || 0) + cards;

  const localHour = new Date(new Date(now).getTime() - offset * 60000).getUTCHours();
  if (lessons > 0 && localHour >= 4 && localHour < EARLY_BIRD_BEFORE_HOUR) entry.early = true;
  if (user.activityLog.filter((log) => log.early).length >= EARLY_BIRD_MORNINGS) {
    user.badges.earlyBird = true;
  }
}

/** Takes back a lesson that was unmarked, without counting as new activity. */
export function undoActivity(user, { points = 0, lessons = 0, tzOffset, now = new Date() }) {
  const offset = cleanOffset(tzOffset);
  const today = dayNumber(now, offset);
  user.totalPoints = Math.max(0, (user.totalPoints || 0) - points);
  const entry = user.activityLog.find((log) => dayNumber(log.date, offset) === today);
  if (entry) {
    entry.lessonsCompleted = Math.max(0, (entry.lessonsCompleted || 0) - lessons);
    entry.points = Math.max(0, (entry.points || 0) - points);
  }
}

/** The streak to show: it has ended if the last activity was before yesterday. */
export function liveStreak(user, tzOffset, now = new Date()) {
  if (!user.lastActivityDate) return 0;
  const offset = cleanOffset(tzOffset);
  const gap = dayNumber(now, offset) - dayNumber(user.lastActivityDate, offset);
  return gap <= 1 ? user.currentStreak : 0;
}

/** Today's entry in the learner's log, if they have done anything yet. */
export function todaysActivity(user, tzOffset, now = new Date()) {
  const offset = cleanOffset(tzOffset);
  const today = dayNumber(now, offset);
  return user.activityLog.find((log) => dayNumber(log.date, offset) === today);
}
