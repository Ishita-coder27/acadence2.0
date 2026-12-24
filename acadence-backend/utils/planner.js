import { addDays, daysBetween, weekday } from "./days.js";

export const MINUTES = { lesson: 25, quiz: 10, revise: 15, cards: 10, code: 25, talk: 20, weak: 15, resume: 15 };
const APP = {
  lesson: "acadence", quiz: "acadence", revise: "acadence", cards: "acadence",
  code: "codevanta", talk: "voca", weak: "voca", resume: "resume",
};
const TITLES = {
  quiz: (topic) => `Take the ${topic} quiz`,
  revise: (topic) => `Go over ${topic} again and redo its quiz`,
  cards: () => "Review your flashcards",
  code: (topic) => `Solve a problem on ${topic}`,
  talk: () => "Do a mock interview",
  weak: () => "Retry your weakest interview answers",
  resume: () => "Check your resume against the job",
};
const MAX_TASKS = 5;
const OVERTIME = 10; // the day's main task may run this many minutes over
const REVIEW_SHARE = 0.2;
const MAX_REVIEW_DAYS = 14;
const LESSONS_IN_A_NEW_COURSE = 3;
const MAX_TOPICS = 12;

const task = (kind, topic = "") => ({ kind, app: APP[kind], topic, title: TITLES[kind]?.(topic) || topic, minutes: MINUTES[kind], done: false });

/** The days someone can study, from today up to the day before the date. */
export function studyDaysUntil(today, date, weekdays) {
  const all = Array.from({ length: Math.max(0, daysBetween(today, date)) }, (_, i) => addDays(today, i));
  const chosen = all.filter((day) => weekdays.includes(weekday(day)));
  return chosen.length ? chosen : all.slice(0, 1);
}

const reviewDaysIn = (count) => (count < 3 ? 0 : Math.min(MAX_REVIEW_DAYS, Math.max(1, Math.round(count * REVIEW_SHARE))));

/**
 * Lays the work out over the days: learn first, practise along the way, and keep the
 * last days for going over everything. `topics` come most important first, each with
 * the `lessons` still to do and whether the `quiz` is.
 */
export function buildDays({ kind, today, date, minutes, weekdays, topics, coding = [] }) {
  const days = studyDaysUntil(today, date, weekdays);
  const reviewFrom = days.length - reviewDaysIn(days.length);
  const interview = kind === "interview";

  const queue = topics.flatMap(({ name, done = 0, lessons = LESSONS_IN_A_NEW_COURSE, quiz = true }) => [
    ...Array.from({ length: lessons }, (_, i) => ({ ...task("lesson", name), title: `Learn ${name}, lesson ${done + i + 1}` })),
    ...(quiz ? [task("quiz", name)] : []),
  ]);
  const learnPerDay = Math.max(1, Math.ceil(queue.length / Math.max(1, reviewFrom)));
  const covered = topics.filter((t) => t.lessons === 0).map((t) => t.name); // finished before, still worth revising
  const turn = { revise: 0, code: 0 };

  const next = {
    learn: () => {
      const unit = queue.shift();
      if (unit && !covered.includes(unit.topic)) covered.push(unit.topic);
      return unit;
    },
    revise: () => (covered.length ? task("revise", covered[turn.revise++ % covered.length]) : null),
    code: () => (coding.length ? task("code", coding[turn.code++ % coding.length]) : null),
    talk: () => (interview ? task("talk") : null),
    weak: () => (interview ? task("weak") : null),
    resume: () => task("resume"),
  };
  const minutesOf = { learn: () => queue[0]?.minutes ?? Infinity, revise: () => MINUTES.revise, code: () => MINUTES.code, talk: () => MINUTES.talk, weak: () => MINUTES.weak, resume: () => MINUTES.resume };

  const wishes = (i) => {
    if (i >= reviewFrom) {
      const unfinished = queue.length ? ["learn"] : [];
      return interview ? [...unfinished, "talk", "revise", "code", "weak"] : [...unfinished, "revise", "code", "revise", "revise"];
    }
    const learn = Array(learnPerDay).fill("learn");
    if (interview && i % 3 === 2) return ["talk", ...learn, "code"];
    return i % 2 && coding.length && covered.length ? ["code", ...learn] : [...learn, "code", ...(queue.length ? [] : ["revise", "talk"])];
  };

  const schedule = days.map((day, i) => {
    const tasks = [];
    let left = minutes;
    const add = (wish) => {
      const length = minutesOf[wish]();
      const mainTask = tasks.every((t) => t.kind === "cards");
      if (tasks.length >= MAX_TASKS || length > left + (mainTask ? OVERTIME : 0)) return;
      const made = next[wish]();
      if (!made || tasks.some((t) => t.kind === made.kind && t.topic === made.topic && t.kind !== "lesson")) return;
      tasks.push(made);
      left -= made.minutes;
    };

    // Short days can't fit flashcards every time
    if (i > 0 && (minutes >= 30 || i % 3 === 2)) {
      tasks.push(task("cards"));
      left -= MINUTES.cards;
    }
    if (interview && days.length > 2 && (i === 0 || (i === Math.floor(reviewFrom / 2) && i > 3))) add("resume");
    const lastDay = i === days.length - 1 && days.length > 2;
    for (const wish of lastDay ? wishes(i).slice(0, 2) : wishes(i)) add(wish);
    for (const wish of ["revise", "weak"]) if (!tasks.some((t) => t.kind !== "cards")) add(wish);
    return { day, tasks };
  });

  const planned = new Set(schedule.flatMap((d) => d.tasks).filter((t) => t.kind === "lesson" || t.kind === "quiz").map((t) => t.topic));
  return { days: schedule, leftOut: topics.filter((t) => t.lessons !== 0 && !planned.has(t.name)).map((t) => t.name), unplanned: queue.length };
}

/** How many new topics there is time to finish, found by trying. Coding practice is assumed, as it takes time. */
export function topicsThatFit(options) {
  for (let count = MAX_TOPICS; count > 1; count--) {
    const topics = Array.from({ length: count }, (_, i) => ({ name: `topic ${i}` }));
    if (!buildDays({ ...options, topics, coding: ["a", "b"] }).unplanned) return count;
  }
  return 1;
}

const SMALL_WORDS = new Set(["a", "an", "and", "for", "in", "of", "on", "the", "to", "with"]);
const wordsOf = (text) => String(text).toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w && !SMALL_WORDS.has(w));

/**
 * Swaps a suggested topic for a course the learner already has on it: "SQL joins and indexes"
 * becomes their "SQL joins". One shared word isn't enough, as "Python" says little about "Python decorators".
 */
export function useOwnCourses(topics, courses) {
  return topics.map((topic) => {
    const words = wordsOf(topic);
    const own = courses.find((course) => {
      const has = wordsOf(course);
      return has.join(" ") === words.join(" ") || (has.length > 1 && has.every((w) => words.includes(w)));
    });
    return own || topic;
  });
}
