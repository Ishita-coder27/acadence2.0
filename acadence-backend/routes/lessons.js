import express from 'express';
import Lesson from '../models/Lesson.js';
import Course from '../models/Course.js';
import User from '../models/User.js';
import { recordActivity, undoActivity } from '../utils/activity.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const LESSON_POINTS = 5;

// Get all lessons for a specific course
router.get('/course/:courseId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    
    // First check if the course belongs to the user
    const course = await Course.findOne({
      _id: req.params.courseId,
      userId: userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const lessons = await Lesson.find({ courseId: req.params.courseId })
      .sort({ order: 1, createdAt: 1 });

    // Add completion status for current user
    const lessonsWithUserStatus = lessons.map(lesson => {
      const lessonObj = lesson.toObject();
      lessonObj.completedByCurrentUser = lesson.completedBy.some(
        id => id.toString() === userId.toString()
      );
      return lessonObj;
    });

    res.json(lessonsWithUserStatus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get a specific lesson
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    const userId = req.user.id || req.user.userId;
    
    // Check if the lesson belongs to a course owned by the user
    const course = await Course.findOne({
      _id: lesson.courseId,
      userId: userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    res.json(lesson);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a new lesson
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id || req.user.userId;
    const { courseId, title, content, points } = req.body;

    // Check if the course belongs to the user
    const course = await Course.findOne({
      _id: courseId,
      userId: userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const lesson = new Lesson({
      courseId,
      title,
      content,
      points: points || 10,
      order: course.totalLessons + 1
    });

    await lesson.save();

    // Update the total lessons count in the course
    course.totalLessons += 1;
    course.source = 'custom';
    await course.save();

    res.status(201).json({
      message: 'Lesson created successfully',
      lesson
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update a lesson
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { title, content, points, completed } = req.body;

    const lesson = await Lesson.findById(req.params.id);

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    // Check if the lesson belongs to a course owned by the user
    const course = await Course.findOne({
      _id: lesson.courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    const updatedLesson = await Lesson.findByIdAndUpdate(
      req.params.id,
      { title, content, points, completed },
      { new: true, runValidators: true }
    );

    // A course the learner rewrote no longer earns a certificate
    if (title !== undefined || content !== undefined) await Course.updateOne({ _id: course._id }, { source: 'custom' });

    // If lesson is marked as completed and it wasn't completed before, update completed lessons count
    if (completed && !lesson.completed) {
      course.completedLessons = (course.completedLessons || 0) + 1;
      await course.save();
    } else if (!completed && lesson.completed) {
      // If lesson is marked as incomplete and it was completed before, decrease the count
      course.completedLessons = Math.max(0, (course.completedLessons || 0) - 1);
      await course.save();
    }

    res.json({
      message: 'Lesson updated successfully',
      lesson: updatedLesson
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete a lesson
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const lesson = await Lesson.findById(req.params.id);

    if (!lesson) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    // Check if the lesson belongs to a course owned by the user
    const course = await Course.findOne({
      _id: lesson.courseId,
      userId: req.user.userId
    });

    if (!course) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    await Lesson.findByIdAndDelete(req.params.id);

    // Update the total lessons count in the course
    course.totalLessons = Math.max(0, (course.totalLessons || 0) - 1);
    course.source = 'custom';
    
    // If the lesson was completed, also decrease the completed lessons count
    if (lesson.completed) {
      course.completedLessons = Math.max(0, (course.completedLessons || 0) - 1);
    }
    
    await course.save();

    res.json({ message: 'Lesson deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Toggle lesson completion (mark/unmark as complete)
router.patch('/:id/complete', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const isCompleting = req.body.isCompleting === true;

    const lesson = await Lesson.findById(req.params.id);
    const course = lesson && (await Course.findOne({ _id: lesson.courseId, userId }));
    if (!course) return res.status(404).json({ message: 'Lesson not found' });

    // The filter makes a double click (two requests at once) count only once.
    const changed = await Lesson.findOneAndUpdate(
      { _id: lesson._id, completedBy: isCompleting ? { $ne: userId } : userId },
      isCompleting
        ? { $addToSet: { completedBy: userId }, completed: true }
        : { $pull: { completedBy: userId }, completed: false },
      { new: true }
    );

    let pointsChange = 0;
    if (changed) {
      course.completedLessons = await Lesson.countDocuments({ courseId: course._id, completedBy: userId });
      await course.save();

      const user = await User.findById(userId);
      if (user) {
        const before = user.totalPoints;
        if (isCompleting) {
          recordActivity(user, { points: LESSON_POINTS, lessons: 1, tzOffset: req.headers['x-timezone-offset'] });
        } else {
          undoActivity(user, { points: LESSON_POINTS, lessons: 1, tzOffset: req.headers['x-timezone-offset'] });
        }
        await user.save();
        pointsChange = user.totalPoints - before;
      }
    }

    const action = !changed ? 'no_change' : isCompleting ? 'completed' : 'unmarked';
    res.json({
      message:
        action === 'completed' ? 'Lesson marked as completed' :
        action === 'unmarked' ? 'Lesson marked as incomplete' :
        'No change made',
      lesson: changed || lesson,
      isCompleted: isCompleting,
      pointsChange,
      action,
    });
  } catch (error) {
    console.error('Error toggling lesson completion:', error.message);
    res.status(500).json({ message: error.message });
  }
});

export default router;
