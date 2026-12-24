import express from "express";
import mongoose from "mongoose";
import Certificate from "../models/Certificate.js";
import Course from "../models/Course.js";
import Lesson from "../models/Lesson.js";
import Quiz from "../models/Quiz.js";
import User from "../models/User.js";
import { authenticateToken } from "../middleware/auth.js";
import { publicLimiter } from "../middleware/rateLimit.js";
import { HttpError, route } from "../utils/http.js";
import { readCode, shortCode } from "../utils/shortCode.js";

const router = express.Router();
export const PASS_SCORE = 70;
const MAX_SKILLS = 4;

const show = ({ code, name, title, difficulty, fromNotes, lessons, score, skills, createdAt, courseId }) => ({
  code, name, title, difficulty, fromNotes, lessons, score, skills, issuedAt: createdAt, courseId,
});

/** What stands between a learner and the certificate for one course. */
async function progressOf(course, userId) {
  const [lessons, done, quizzes] = await Promise.all([
    Lesson.countDocuments({ courseId: course._id }),
    Lesson.countDocuments({ courseId: course._id, completedBy: userId }),
    Quiz.find({ courseId: course._id }).select("attempts.userId attempts.score").lean(),
  ]);
  const scores = quizzes.flatMap((q) => q.attempts).filter((a) => String(a.userId) === String(userId)).map((a) => a.score);
  const score = scores.length ? Math.max(...scores) : null;
  const possible = !["outline", "custom"].includes(course.source);
  return { possible, lessons, done, score, passScore: PASS_SCORE, ready: possible && lessons > 0 && done === lessons && score >= PASS_SCORE };
}

// Anyone with the code can check a certificate. It shows nothing that isn't printed on it.
router.get("/check/:code", publicLimiter, route(async (req, res) => {
  const certificate = await Certificate.findOne({ code: readCode(req.params.code) });
  if (!certificate) throw new HttpError(404, "There is no certificate with this code");
  const { courseId, ...visible } = show(certificate);
  res.json(visible);
}));

router.use(authenticateToken);

router.get("/", route(async (req, res) => {
  res.json((await Certificate.find({ userId: req.user.userId }).sort({ createdAt: -1 })).map(show));
}));

const ownCourse = async (id, userId) => {
  const course = mongoose.isValidObjectId(id) && (await Course.findOne({ _id: id, userId }));
  if (!course) throw new HttpError(404, "Course not found");
  return course;
};

// Used on the course page: the certificate if there is one, else what is still missing
router.get("/course/:courseId", route(async (req, res) => {
  const { userId } = req.user;
  const course = await ownCourse(req.params.courseId, userId);
  const certificate = await Certificate.findOne({ userId, courseId: course._id });
  res.json({ certificate: certificate && show(certificate), ...(await progressOf(course, userId)) });
}));

// Issues the certificate. Asking again returns the same one, with the learner's current name on it.
router.post("/", route(async (req, res) => {
  const { userId } = req.user;
  const course = await ownCourse(req.body.courseId, userId);
  const user = await User.findById(userId);
  const existing = await Certificate.findOneAndUpdate({ userId, courseId: course._id }, { name: user.name }, { new: true });
  if (existing) return res.json(show(existing));

  const progress = await progressOf(course, userId);
  if (!progress.possible) throw new HttpError(403, "This kind of course can't earn a certificate");
  if (!progress.ready) {
    throw new HttpError(403, `Finish every lesson and score at least ${PASS_SCORE}% in the quiz first`, { progress });
  }
  try {
    const certificate = await Certificate.create({
      code: shortCode(3), userId, courseId: course._id, name: user.name, title: course.title,
      difficulty: course.difficulty, fromNotes: course.source === "notes",
      lessons: progress.lessons, score: progress.score, skills: course.learningObjectives.slice(0, MAX_SKILLS),
    });
    res.status(201).json(show(certificate));
  } catch (error) {
    if (error.code !== 11000) throw error;
    const winner = await Certificate.findOne({ userId, courseId: course._id }); // two clicks at once
    if (!winner) throw error;
    res.json(show(winner));
  }
}));

export default router;
