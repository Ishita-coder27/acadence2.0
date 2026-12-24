// Spaced repetition, after the SM-2 method: each time a card is remembered it waits
// longer, and cards that are forgotten or feel hard come back sooner.
export const GRADES = ["forgot", "hard", "good", "easy"];

const EASE = { start: 2.5, min: 1.3, max: 3 };
const EASE_CHANGE = { forgot: -0.2, hard: -0.15, good: 0, easy: 0.15 };
const FIRST_INTERVAL = { forgot: 0, hard: 1, good: 2, easy: 4 };
const HARD_FACTOR = 1.2;
const EASY_BONUS = 1.3;
const MAX_INTERVAL = 365;

/** The card's next interval (in days, 0 = again today) and ease after this answer. */
export function schedule({ interval = 0, ease = EASE.start }, grade) {
  const nextEase = Math.min(EASE.max, Math.max(EASE.min, ease + EASE_CHANGE[grade]));
  if (grade === "forgot" || interval < 1) return { interval: FIRST_INTERVAL[grade], ease: nextEase };

  const factor = { hard: HARD_FACTOR, good: ease, easy: ease * EASY_BONUS }[grade];
  // Always at least a day longer, so a card never gets stuck
  return { interval: Math.min(MAX_INTERVAL, Math.max(interval + 1, Math.round(interval * factor))), ease: nextEase };
}

/** What each answer would do, for the labels on the buttons. */
export const preview = (card) => Object.fromEntries(GRADES.map((grade) => [grade, schedule(card, grade).interval]));
