import assert from "node:assert/strict";
import test from "node:test";
import { addDays, daysBetween, isDay, logDay, mondayOf, startOf, todayFor } from "../utils/days.js";
import { buildDays, studyDaysUntil, topicsThatFit, useOwnCourses } from "../utils/planner.js";

const TODAY = "2026-12-24";
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const plan = (options) =>
  buildDays({ kind: "exam", today: TODAY, date: addDays(TODAY, 14), minutes: 60, weekdays: EVERY_DAY, topics: [{ name: "A" }, { name: "B" }], ...options });
const allTasks = (built) => built.days.flatMap((d) => d.tasks);

test("days follow the learner's calendar", () => {
  assert.equal(todayFor(-330, new Date("2026-12-24T20:00:00Z")), "2026-12-25"); // India is already a day ahead
  assert.equal(todayFor(480, new Date("2026-12-24T05:00:00Z")), "2026-12-23");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(mondayOf("2026-12-27"), "2026-12-21");
  assert.equal(mondayOf("2026-12-21"), "2026-12-21");
  assert.ok(!isDay("2026-02-30") && !isDay("24-12-2026") && !isDay(null) && isDay("2028-02-29"));
});

test("a friend's day stays the same day from another timezone", () => {
  for (const owner of [-780, -540, -330, -60, 0, 300, 480, 600]) {
    assert.equal(logDay(startOf("2026-12-24", owner)), "2026-12-24", `offset ${owner}`);
  }
});

test("every plan keeps to the chosen days and time", () => {
  for (const kind of ["exam", "interview"]) {
    for (const minutes of [20, 40, 60, 90, 120]) {
      for (const length of [1, 2, 3, 7, 30, 180]) {
        for (const weekdays of [EVERY_DAY, [1, 3, 5]]) {
          for (const coding of [[], ["Arrays", "Trees"]]) {
            const date = addDays(TODAY, length);
            const count = topicsThatFit({ kind, today: TODAY, date, minutes, weekdays });
            const built = plan({ kind, minutes, date, weekdays, coding, topics: Array.from({ length: count }, (_, i) => ({ name: `T${i}` })) });
            const label = `${kind} ${minutes}min ${length} days ${weekdays.length}/week ${coding.length} coding`;
            assert.ok(built.days.length >= 1, label);
            for (const { day, tasks } of built.days) {
              assert.ok(day >= TODAY && day < date, label);
              assert.ok(tasks.some((t) => t.kind !== "cards"), `${label}: ${day} has nothing but flashcards`);
              assert.ok(tasks.reduce((sum, t) => sum + t.minutes, 0) <= minutes + 10, `${label}: ${day} is too long`);
            }
            if (length > 1) assert.deepEqual(built.leftOut, [], `${label}: suggested topics must fit`);
            if (kind === "exam") assert.ok(!allTasks(built).some((t) => ["talk", "weak", "resume"].includes(t.kind)), label);
          }
        }
      }
    }
  }
});

test("a quiz comes after its lessons, and topics are learned in order", () => {
  const order = allTasks(plan({ kind: "interview", coding: ["Arrays"] })).filter((t) => ["lesson", "quiz"].includes(t.kind));
  assert.deepEqual(order.map((t) => t.kind + t.topic), ["lessonA", "lessonA", "lessonA", "quizA", "lessonB", "lessonB", "lessonB", "quizB"]);
});

test("finished lessons aren't planned again, and what doesn't fit is reported", () => {
  const known = plan({ topics: [{ name: "A", lessons: 0, quiz: false }, { name: "B", done: 2, lessons: 1, quiz: true }] });
  assert.deepEqual(allTasks(known).filter((t) => t.kind === "lesson").map((t) => t.title), ["Learn B, lesson 3"]);
  assert.ok(allTasks(known).some((t) => t.kind === "revise" && t.topic === "A"));
  const tight = plan({ date: addDays(TODAY, 2), minutes: 40, topics: ["A", "B", "C"].map((name) => ({ name })) });
  assert.deepEqual(tight.leftOut, ["B", "C"]);
});

test("an interview plan uses all four apps", () => {
  assert.deepEqual(new Set(allTasks(plan({ kind: "interview", coding: ["Arrays"] })).map((t) => t.app)), new Set(["acadence", "codevanta", "voca", "resume"]));
});

test("someone who only studies on days before the date never gets an empty plan", () => {
  assert.deepEqual(studyDaysUntil(TODAY, addDays(TODAY, 2), [1]), [TODAY]);
  assert.equal(daysBetween(TODAY, "2027-01-01"), 8);
});

test("courses the learner already has are used instead of near copies", () => {
  const own = ["SQL joins", "Python", "Operating systems"];
  assert.deepEqual(useOwnCourses(["SQL joins and indexes", "python", "Python decorators", "The Operating Systems", "SQL"], own), ["SQL joins", "Python", "Python decorators", "Operating systems", "SQL"]);
  assert.deepEqual(useOwnCourses(["Graphs"], []), ["Graphs"]);
});
