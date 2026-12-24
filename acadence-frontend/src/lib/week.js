/** Lessons and points earned since Monday, in the learner's own timezone. */
export function thisWeek(activityLog = []) {
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return activityLog
    .filter((log) => new Date(log.date) >= monday)
    .reduce(
      (sum, log) => ({
        lessons: sum.lessons + (log.lessonsCompleted || 0),
        points: sum.points + (log.points || 0),
      }),
      { lessons: 0, points: 0 }
    );
}
