import { addDays, daysBetween, logDay, mondayOf } from "./days.js";

export const CHALLENGE_POINTS = 30;
// A new challenge every Monday, the same for everyone
export const CHALLENGES = [
  { id: "lessons", title: "Finish 6 lessons", metric: "lessons", goal: 6 },
  { id: "cards", title: "Review 60 flashcards", metric: "cards", goal: 60 },
  { id: "code", title: "Solve 5 problems in Codevanta", metric: "code", goal: 5 },
  { id: "days", title: "Study on 5 different days", metric: "days", goal: 5 },
  { id: "talk", title: "Finish 3 mock interviews in Voca AI", metric: "talk", goal: 3 },
  { id: "points", title: "Earn 120 points", metric: "points", goal: 120 },
];
const FIRST_MONDAY = "2026-12-21";

export const challengeFor = (monday) => {
  const week = daysBetween(FIRST_MONDAY, monday) / 7;
  return CHALLENGES[((week % CHALLENGES.length) + CHALLENGES.length) % CHALLENGES.length];
};

/** What someone's activity log adds up to in the week that starts on `monday`. */
export function sumWeek(activityLog, monday) {
  const total = { points: 0, lessons: 0, cards: 0, days: 0 };
  for (const log of activityLog) {
    if (mondayOf(logDay(log.date)) !== monday) continue;
    const active = log.points || log.lessonsCompleted || log.cardsReviewed;
    total.points += log.points || 0;
    total.lessons += log.lessonsCompleted || 0;
    total.cards += log.cardsReviewed || 0;
    total.days += active ? 1 : 0;
  }
  return total;
}

export const lastWeek = (monday) => addDays(monday, -7);
