import Course from "../models/Course.js";
import Lesson from "../models/Lesson.js";
import Quiz from "../models/Quiz.js";
import { HttpError, cleanText } from "./http.js";

const LEVELS = ["beginner", "intermediate", "advanced"];
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** The option an AI's answer points at. It sometimes replies "B" or "B) ..." instead of the text. */
export function findAnswer(options, answer) {
  const exact = options.find((option) => same(option, answer));
  if (exact !== undefined) return exact;
  const letter = String(answer ?? "").trim().match(/^(?:option\s+)?([a-z])(?:[).:].*)?$/i)?.[1];
  return letter ? options[letter.toLowerCase().charCodeAt(0) - 97] : undefined;
}

/** Keeps only questions that can really be answered: distinct options, one of them correct. */
export function cleanQuestions(questions) {
  return (Array.isArray(questions) ? questions : []).flatMap((q) => {
    const options = [...new Set((Array.isArray(q?.options) ? q.options : []).map((o) => String(o).trim()).filter(Boolean))];
    const correctAnswer = findAnswer(options, q?.correctAnswer ?? q?.answer);
    const ques = cleanText(q?.ques ?? q?.question, 1000);
    if (!ques || options.length < 2 || correctAnswer === undefined) return [];
    return [{ ques, options, correctAnswer, explanation: cleanText(q.explanation, 2000) }];
  });
}

/** Stores a course the AI wrote, with its lessons and quiz, or nothing at all if it is incomplete. */
export async function saveCourse(userId, data, { topic, difficulty, source }) {
  const lessons = (Array.isArray(data?.lessons) ? data.lessons : []).filter((l) => l?.title && l?.content);
  const questions = cleanQuestions(data?.quiz?.questions);
  const title = cleanText(data?.course?.title, 200);
  if (!title || !lessons.length || !questions.length) {
    throw new HttpError(500, "The AI's answer was incomplete. Please try again.");
  }

  const course = await Course.create({
    userId,
    title,
    topic: topic || cleanText(data.course.topic, 200) || title,
    description: cleanText(data.course.description, 3000),
    difficulty: LEVELS.includes(difficulty) ? difficulty : "beginner",
    estimatedDuration: cleanText(data.course.estimatedDuration, 100),
    learningObjectives: (Array.isArray(data.course.learningObjectives) ? data.course.learningObjectives : []).slice(0, 8).map(String),
    totalLessons: lessons.length,
    source,
  });
  try {
    const savedLessons = await Lesson.insertMany(
      lessons.map((lesson, i) => ({
        courseId: course._id,
        title: String(lesson.title),
        content: String(lesson.content),
        order: i + 1,
        points: Number(lesson.points) || 10,
        duration: cleanText(lesson.duration, 60),
        videoSearchTerm: cleanText(lesson.videoSearchTerm, 200),
      }))
    );
    const quiz = await Quiz.create({
      courseId: course._id,
      title: cleanText(data.quiz.title, 200) || `${title} quiz`,
      description: cleanText(data.quiz.description, 1000),
      questions,
      score: Number(data.quiz.score) || 100,
    });
    return { course, lessons: savedLessons, quiz };
  } catch (error) {
    // Half a course is worse than none
    await Promise.all([Course, Lesson].map((Model) => Model.deleteMany(Model === Course ? { _id: course._id } : { courseId: course._id })));
    throw error;
  }
}
