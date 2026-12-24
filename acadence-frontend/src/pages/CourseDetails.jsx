import React, { useState, useEffect, useContext } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import {
  FaGraduationCap,
  FaSpinner,
  FaArrowLeft,
  FaQuestionCircle,
  FaCheck,
  FaTrash,
} from "react-icons/fa";
import toast from "react-hot-toast";
import { AuthContext } from "../context/AuthContext";
import API_BASE_URL from "../config";
import QuizTaker from "../components/QuizTaker";
import CourseExtras from "../components/CourseExtras";
import Headline from "../suite/Headline";
import LessonStop from "../components/LessonStop";
import { api, messageOf } from "../lib/api";
import { award, celebrate } from "../suite/suite";

export default function CourseDetails() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, refreshUser } = useContext(AuthContext);

  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [expandedLesson, setExpandedLesson] = useState(null);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [showUnenrollModal, setShowUnenrollModal] = useState(false);

  // Check if we're on the quiz route
  const isQuizRoute = location.pathname.includes('/quiz');

  useEffect(() => {
    fetchCourseDetails();
  }, [courseId]);

  // Each screen starts at its top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [isQuizRoute]);

  const fetchCourseDetails = async () => {
    try {
      setLoading(true);
      const authToken = localStorage.getItem('token');

      // Fetch course details
      const courseResponse = await axios.get(
        `${API_BASE_URL}/api/courses/${courseId}`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );

      // Fetch lessons
      const lessonsResponse = await axios.get(
        `${API_BASE_URL}/api/lessons/course/${courseId}`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );

      // Fetch quiz
      const quizResponse = await axios.get(
        `${API_BASE_URL}/api/quizzes/course/${courseId}`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );

      setCourse(courseResponse.data);
      setLessons(lessonsResponse.data);
      setQuiz(quizResponse.data[0]); // Get first quiz
      
      // Set completed lessons - check if user has completed them
      const completed = lessonsResponse.data
        .filter(lesson => lesson.completedByCurrentUser)
        .map(lesson => lesson._id);
      setCompletedLessons(completed);
      
    } catch (error) {
      console.error("Error fetching course details:", error);
      toast.error("Failed to load course details");
      navigate("/dashboard/allcourses");
    } finally {
      setLoading(false);
    }
  };

  const handleLessonComplete = async (lessonId, from) => {
    try {
      const { pointsChange } = await api("patch", `/lessons/${lessonId}/complete`, { isCompleting: true });
      setCompletedLessons((done) => [...new Set([...done, lessonId])]);
      setCourse((c) => ({ ...c, completedLessons: Math.min(c.totalLessons, c.completedLessons + 1) }));
      // The next lesson opens once this one's points are on their way
      const next = lessons.find((l) => l._id !== lessonId && !completedLessons.includes(l._id));
      const arrived = award(pointsChange, from);
      setExpandedLesson(next?._id ?? null);
      if (!next) celebrate();
      await arrived;
      await refreshUser();
    } catch (error) {
      toast.error(messageOf(error));
    }
  };

  // The result stays on screen, so only the points in the header are refreshed
  const handleQuizComplete = () => refreshUser();

  const handleUnenroll = async () => {
    try {
      const authToken = localStorage.getItem('token');
      await axios.delete(
        `${API_BASE_URL}/api/courses/${courseId}`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );

      setShowUnenrollModal(false);
      navigate("/dashboard/allcourses");
    } catch (error) {
      console.error("Error unenrolling from course:", error);
      setShowUnenrollModal(false);
    }
  };

  const toggleLesson = (lessonId) => {
    setExpandedLesson(expandedLesson === lessonId ? null : lessonId);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ 
        color: 'var(--color-text-primary)' 
      }}>
        <div className="text-center">
          <suite-loader style={{ width: "300px" }} aria-hidden="true" />
          <p className="mt-5 s-muted" role="status">Loading your course...</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ 
        color: 'var(--color-text-primary)' 
      }}>
        <div className="text-center">
          <p className="text-xl" style={{ color: 'var(--color-text-secondary)' }}>Course not found</p>
          <button
            onClick={() => navigate("/dashboard/allcourses")}
            className="mt-4 px-6 py-2 rounded-lg transition"
            style={{
              backgroundColor: 'var(--color-primary)',
              color: 'var(--color-text-inverse)'
            }}
          >
            Back to Courses
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-32 px-4 sm:px-6" style={{ 
      color: 'var(--color-text-primary)' 
    }}>
      <div className="max-w-7xl mx-auto">
        {/* Unenroll Confirmation Modal */}
        {showUnenrollModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-[var(--s-raised)] rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl" style={{
              backgroundColor: 'var(--color-bg-elevated)',
              borderColor: 'var(--color-border-light)'
            }}>
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 dark:bg-red-900/30 mb-4">
                  <FaTrash className="h-8 w-8 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>
                  Unenroll from Course?
                </h3>
                <p className="text-base mb-6" style={{ color: 'var(--color-text-secondary)' }}>
                  Are you sure you want to unenroll from this course? This will delete all your progress and cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowUnenrollModal(false)}
                    className="flex-1 px-6 py-3 rounded-xl font-bold transition-all border-2"
                    style={{
                      borderColor: 'var(--color-border-light)',
                      color: 'var(--color-text-primary)',
                      backgroundColor: 'var(--color-bg-secondary)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUnenroll}
                    className="flex-1 px-6 py-3 rounded-xl font-bold transition-all bg-red-600 text-white hover:bg-red-700"
                  >
                    Unenroll
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {!isQuizRoute && <>
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <button
            onClick={() => navigate("/dashboard/allcourses")}
            className="flex items-center gap-2 px-4 py-2 rounded-lg transition font-semibold"
            style={{ 
              color: 'var(--color-text-secondary)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-text-primary)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--color-text-secondary)'}
          >
            <FaArrowLeft />
            Back to All Courses
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all font-bold shadow-lg hover:shadow-xl"
              style={{
                background: 'var(--s-accent)',
                color: 'var(--s-on-accent)'
              }}
            >
              <FaGraduationCap />
              Go to Dashboard
            </button>

            <button
              onClick={() => setShowUnenrollModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all font-bold border-2 border-red-500/40 text-red-400 hover:bg-red-500/20 shadow-lg"
            >
              <FaTrash />
              Unenroll
            </button>
          </div>
        </div>

        {/* Course Header */}
        <header className="course-head">
          <h1 className="s-display"><Headline>{course.title}</Headline></h1>
          <p>{course.description}</p>
          <dl className="totals">
            <div><dt>Lessons</dt><dd>{course.completedLessons}<small>/{course.totalLessons}</small></dd></div>
            {course.estimatedDuration && <div><dt>Time</dt><dd className="words">{course.estimatedDuration}</dd></div>}
            <div><dt>Level</dt><dd className="words capitalize">{course.difficulty}</dd></div>
          </dl>
          <div className="s-meter" role="img" aria-label={`${course.completedLessons} of ${course.totalLessons} lessons finished`}>
            <span style={{ width: `${(course.completedLessons / Math.max(1, course.totalLessons)) * 100}%` }} />
          </div>
          {course.learningObjectives?.length > 0 && (
            <>
              <h2>What you'll be able to do</h2>
              <ul>{course.learningObjectives.map((objective) => <li key={objective}><FaCheck aria-hidden="true" />{objective}</li>)}</ul>
            </>
          )}
        </header>

        {/* Lessons Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-6">
            {course.totalLessons > 0 && course.completedLessons === course.totalLessons ? "Lessons, all finished" : "Lessons"}
          </h2>

          <ol className="lessons">
            {lessons.map((lesson, index) => (
              <LessonStop
                key={lesson._id}
                lesson={lesson}
                number={index + 1}
                done={completedLessons.includes(lesson._id)}
                open={expandedLesson === lesson._id}
                onToggle={() => toggleLesson(lesson._id)}
                onFinish={(from) => handleLessonComplete(lesson._id, from)}
              />
            ))}
          </ol>
        </div>

        </>}

        {/* Quiz Section */}
        {quiz && (
          <div className="rounded-2xl p-4 sm:p-8 border" style={{
            backgroundColor: 'var(--color-bg-elevated)',
            borderColor: 'var(--color-border-light)'
          }}>
            {!isQuizRoute ? (
              <>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-3xl font-bold flex items-center gap-3 mb-2" style={{ color: 'var(--color-text-primary)' }}>
                      <FaQuestionCircle style={{ color: 'var(--color-accent)' }} />
                      {quiz.title}
                    </h2>
                    <p style={{ color: 'var(--color-text-secondary)' }}>{quiz.description}</p>
                    <div className="flex items-center gap-4 mt-3">
                      <p style={{ color: 'var(--s-accent-ink)' }}>
                        <strong>Questions:</strong> {quiz.questions.length}
                      </p>
                      <p style={{ color: 'var(--color-success)' }}>
                        <strong>Reward:</strong> 20 Learning Points
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => navigate(`/course/${courseId}/quiz`)}
                  className="w-full py-4 rounded-lg font-semibold text-lg transition-all transform hover:scale-[1.02]"
                  style={{
                    background: 'var(--gradient-primary)',
                    color: 'var(--color-text-inverse)'
                  }}
                >
                  Take Quiz
                </button>
              </>
            ) : (
              <div>
                <button
                  onClick={() => navigate(`/course/${courseId}`)}
                  className="flex items-center gap-2 mb-6 transition"
                  style={{ color: 'var(--color-text-secondary)' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-text-primary)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--color-text-secondary)'}
                >
                  <FaArrowLeft />
                  Back to Course
                </button>
                <QuizTaker quiz={quiz} onComplete={handleQuizComplete} />
              </div>
            )}
          </div>
        )}

        {!isQuizRoute && <CourseExtras key={completedLessons.length} courseId={courseId} />}
      </div>
    </div>
  );
}
