import express from 'express';
import Quiz from '../models/Quiz.js';
import Course from '../models/Course.js';
import User from '../models/User.js';
import { authenticateToken } from '../middleware/auth.js';
import { recordActivity } from '../utils/activity.js';

const router = express.Router();
const QUIZ_POINTS = 20;

// What the learner sees before submitting: the answers stay on the server.
export const hideAnswers = (quiz) => {
  const { questions, attempts, ...rest } = quiz.toObject();
  return {
    ...rest,
    questions: questions.map(({ _id, ques, options }) => ({ _id, ques, options })),
  };
};

// Get all quizzes for a specific course
router.get('/course/:courseId', authenticateToken, async (req, res) => {
  try {
    // First check if the course belongs to the user
    const course = await Course.findOne({
      _id: req.params.courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const quizzes = await Quiz.find({ courseId: req.params.courseId })
      .sort({ createdAt: 1 });

    res.json(quizzes.map(hideAnswers));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get a specific quiz (without answers for security)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // Check if the quiz belongs to a course owned by the user
    const course = await Course.findOne({
      _id: quiz.courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    res.json(hideAnswers(quiz));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a new quiz
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { courseId, title, description, questions, score } = req.body;

    // Check if the course belongs to the user
    const course = await Course.findOne({
      _id: courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const quiz = new Quiz({
      courseId,
      title,
      description,
      questions, // Array of question objects: [{ques: "question text", answer: "correct answer"}, ...]
      score
    });

    await quiz.save();
    await Course.updateOne({ _id: courseId }, { source: 'custom' });

    res.status(201).json({
      message: 'Quiz created successfully',
      quiz
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a quiz
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { title, description, questions, score } = req.body;

    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // Check if the quiz belongs to a course owned by the user
    const course = await Course.findOne({
      _id: quiz.courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    const updatedQuiz = await Quiz.findByIdAndUpdate(
      req.params.id,
      { title, description, questions, score },
      { new: true, runValidators: true }
    );
    await Course.updateOne({ _id: quiz.courseId }, { source: 'custom' });

    res.json({
      message: 'Quiz updated successfully',
      quiz: updatedQuiz
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a quiz
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // Check if the quiz belongs to a course owned by the user
    const course = await Course.findOne({
      _id: quiz.courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    await Quiz.findByIdAndDelete(req.params.id);
    await Course.updateOne({ _id: quiz.courseId }, { source: 'custom' });

    res.json({ message: 'Quiz deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Submit quiz and check answers
router.post('/:id/submit', authenticateToken, async (req, res) => {
  try {
    const { answers } = req.body; // Array of selected answer strings
    const userId = req.user.userId;

    const quiz = await Quiz.findById(req.params.id);
    if (!quiz || !(await Course.exists({ _id: quiz.courseId, userId }))) {
      return res.status(404).json({ message: 'Quiz not found' });
    }
    if (!Array.isArray(answers) || answers.length !== quiz.questions.length) {
      return res.status(400).json({ message: 'Number of answers does not match number of questions' });
    }

    const normalize = (value) => String(value ?? '').toLowerCase().trim();
    const results = quiz.questions.map((question, questionIndex) => ({
      questionIndex,
      selectedAnswer: String(answers[questionIndex] ?? ''),
      isCorrect: normalize(answers[questionIndex]) === normalize(question.correctAnswer),
    }));
    const correctAnswers = results.filter((r) => r.isCorrect).length;
    const totalQuestions = quiz.questions.length;
    const score = Math.round((correctAnswers / totalQuestions) * 100);
    const attempt = { userId, score, totalQuestions, answers: results, completedAt: new Date() };

    // The filter lets only one request be "the first attempt", so submitting
    // twice at once cannot award the points twice.
    const first = await Quiz.updateOne(
      { _id: quiz._id, 'attempts.userId': { $ne: userId } },
      { $push: { attempts: attempt } }
    );
    const alreadyCompleted = first.modifiedCount === 0;
    if (alreadyCompleted) await Quiz.updateOne({ _id: quiz._id }, { $push: { attempts: attempt } });

    let pointsAwarded = 0;
    const user = await User.findById(userId);
    if (user) {
      if (!alreadyCompleted) {
        recordActivity(user, { points: QUIZ_POINTS, tzOffset: req.headers['x-timezone-offset'] });
        pointsAwarded = QUIZ_POINTS;
      }
      if (score === 100) user.badges.perfectionist = true;
      await user.save();
    }

    res.json({
      message: 'Quiz submitted successfully',
      score,
      correctAnswers,
      totalQuestions,
      percentage: score,
      pointsAwarded,
      alreadyCompleted,
      results: results.map((r, i) => ({
        ...r,
        correctAnswer: quiz.questions[i].correctAnswer,
        explanation: quiz.questions[i].explanation,
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
