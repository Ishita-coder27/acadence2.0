import assert from "node:assert/strict";
import test from "node:test";
import { cleanQuestions, findAnswer } from "../utils/saveCourse.js";
import { readCode, shortCode } from "../utils/shortCode.js";
import { preview, schedule } from "../utils/spacing.js";
import { CHALLENGES, challengeFor, sumWeek } from "../utils/week.js";
import { addDays, startOf } from "../utils/days.js";

test("remembered cards wait longer each time", () => {
  let card = {};
  const waits = Array.from({ length: 6 }, () => (card = schedule(card, "good")).interval);
  assert.deepEqual(waits, [2, 5, 13, 33, 83, 208]);
});

test("forgotten cards come back today and are easier to lose again", () => {
  const card = schedule({ interval: 30, ease: 2.5 }, "forgot");
  assert.deepEqual(card, { interval: 0, ease: 2.3 });
  let hard = { interval: 1, ease: 1.3 };
  for (let i = 0; i < 20; i++) {
    const next = schedule(hard, "hard");
    assert.ok(next.interval > hard.interval && next.ease >= 1.3);
    hard = next;
  }
});

test("better answers never mean a shorter wait, and nothing waits over a year", () => {
  for (const interval of [0, 1, 2, 5, 40, 300, 365]) {
    for (const ease of [1.3, 2.5, 3]) {
      const { forgot, hard, good, easy } = preview({ interval, ease });
      assert.ok(forgot === 0 && hard <= good && good <= easy && easy <= 365, `${interval} ${ease}: ${[hard, good, easy]}`);
    }
  }
});

test("quiz answers are matched however the AI writes them", () => {
  const options = ["Queue", "Stack", "Tree"];
  for (const answer of ["Stack", " stack ", "B", "b)", "B. Stack", "Option B"]) assert.equal(findAnswer(options, answer), "Stack", answer);
  for (const answer of ["Heap", "Z", "", undefined]) assert.equal(findAnswer(options, answer), undefined, String(answer));
});

test("questions nobody could answer are dropped", () => {
  const good = { ques: "Which is LIFO?", options: ["Queue", "Stack"], answer: "Stack" };
  const kept = cleanQuestions([good, { ...good, answer: "Heap" }, { ...good, options: ["Stack", "Stack"] }, { ...good, ques: "" }, null, "text"]);
  assert.deepEqual(kept, [{ ques: "Which is LIFO?", options: ["Queue", "Stack"], correctAnswer: "Stack", explanation: "" }]);
  assert.deepEqual(cleanQuestions(undefined), []);
});

test("codes survive being typed by hand", () => {
  const code = shortCode(2);
  assert.match(code, /^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  assert.equal(readCode(` ${code.toLowerCase().replace("-", " ")} `), code);
  assert.equal(readCode({ $ne: null }).length > 0, true); // turned into harmless text
  assert.equal(readCode(undefined), "");
});

test("the week runs from Monday to Sunday", () => {
  const log = (day, points, more) => ({ date: startOf(day, -330), points, lessonsCompleted: 0, ...more });
  const logs = [log("2026-12-20", 100), log("2026-12-21", 5, { lessonsCompleted: 1 }), log("2026-12-27", 7, { cardsReviewed: 4 }), log("2026-12-26", 0), log("2026-12-28", 100)];
  assert.deepEqual(sumWeek(logs, "2026-12-21"), { points: 12, lessons: 1, cards: 4, days: 2 });
});

test("a new challenge starts each week and they all take turns", () => {
  const weeks = Array.from({ length: CHALLENGES.length }, (_, i) => challengeFor(addDays("2026-12-21", i * 7)).id);
  assert.equal(new Set(weeks).size, CHALLENGES.length);
  assert.ok(challengeFor("2026-11-30").goal > 0);
});
