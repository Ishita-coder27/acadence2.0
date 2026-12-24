import React, { useContext, useState, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";
import axios from "axios";
import API_BASE_URL from "../config";
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import {
  FaBookOpen,
  FaCertificate,
  FaMedal,
  FaChartLine,
  FaSpinner,
} from "react-icons/fa";

export default function Progress() {
  const { user } = useContext(AuthContext);
  const [stats, setStats] = useState({
    
    completed: 0,
    
    points: 0,
  });
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const { data: certificates } = useApi("/certificates");

  useEffect(() => {
    const fetchProgressData = async () => {
      try {
        const token = localStorage.getItem('token');
        const userId = user?.id || user?._id;
        
        if (userId && token) {
          // Fetch user data for points
          const userResponse = await axios.get(
            `${API_BASE_URL}/api/users/${userId}`,
            {
              headers: { Authorization: `Bearer ${token}` }
            }
          );

          // Fetch user's courses
          const coursesResponse = await axios.get(
            `${API_BASE_URL}/api/courses/user`,
            {
              headers: { Authorization: `Bearer ${token}` }
            }
          );

          // Calculate stats
          let totalCompleted = 0;
          let totalLessons = 0;
          const coursesList = [];
          
          for (const course of coursesResponse.data) {
            totalCompleted += course.completedLessons || 0;
            totalLessons += course.totalLessons || 0;
            
            const progress = course.totalLessons > 0 
              ? Math.round((course.completedLessons / course.totalLessons) * 100) 
              : 0;
              
            coursesList.push({
              id: course._id,
              title: course.title,
              progress,
              completedLessons: course.completedLessons || 0,
              totalLessons: course.totalLessons || 0,
            });
          }

          
          
          setStats({
        
            completed: totalCompleted,
      
            points: userResponse.data.totalPoints || user?.totalPoints || 0,
          });

          setCourses(coursesList);
        }
      } catch (error) {
        console.error("Error fetching progress data:", error);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchProgressData();
    }
  }, [user, user?.totalPoints]); // Refresh when points change

  const finished = courses.filter((c) => c.progress === 100).length;
  const achievements = [
    { title: "Finish 10 lessons", now: stats.completed, goal: 10 },
    { title: "Learn 7 days in a row", now: user?.longestStreak || 0, goal: 7 },
    { title: "Finish 3 courses", now: finished, goal: 3 },
  ];

  return (
    <div className="pt-16 pb-8 px-8" style={{ color: 'var(--color-text-primary)' }}>
      {/* Header */}
      <header className="mb-10">
        <h1 className="text-4xl font-extrabold mb-2 flex items-center gap-3" style={{ 
          color: 'var(--color-text-primary)'
        }}>
          <FaChartLine style={{ color: 'var(--s-accent-ink)' }} /> Your Progress
        </h1>
        <p className="text-lg" style={{ color: 'var(--color-text-secondary)' }}>
          Keep going {user?.name || "Learner"}! Here's how far you've come
        </p>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <FaSpinner className="text-6xl animate-spin" style={{ color: 'var(--s-accent-ink)' }} />
        </div>
      ) : (
        <>
          <dl className="totals">
            <div><dt>Lessons finished</dt><dd><count-up value={stats.completed} /></dd></div>
            <div><dt>Points earned</dt><dd><count-up value={stats.points} /></dd></div>
          </dl>

          {/* Course Progress */}
          <section className="mb-12">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
              <FaBookOpen style={{ color: 'var(--s-accent-ink)' }} /> Course Progress
            </h2>
            {courses.length === 0 ? (
              <div className="p-8 rounded-2xl shadow-lg border text-center" style={{
                backgroundColor: 'var(--color-bg-elevated)',
                borderColor: 'var(--color-border-light)'
              }}>
                <p style={{ color: 'var(--color-text-secondary)' }}>No courses started yet. Generate your first course!</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {courses.map((course) => (
                  <div
                    key={course.id}
                    className="p-6 rounded-2xl shadow-lg border"
                    style={{
                      backgroundColor: 'var(--color-bg-elevated)',
                      borderColor: 'var(--color-border-light)'
                    }}
                  >
                    <h3 className="font-semibold mb-3" style={{ color: 'var(--color-text-primary)' }}>{course.title}</h3>
                    <div className="flex justify-between text-sm mb-2" style={{ color: 'var(--color-text-secondary)' }}>
                      <span>{course.completedLessons} / {course.totalLessons} lessons</span>
                      <span>{course.progress}%</span>
                    </div>
                    <div className="s-meter" aria-hidden="true"><span style={{ width: `${course.progress}%` }} /></div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {certificates?.length > 0 && (
            <section className="mb-12">
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <FaCertificate style={{ color: 'var(--s-accent-ink)' }} aria-hidden="true" /> Certificates
              </h2>
              <ul className="certificates">
                {certificates.map(({ code, title, score, issuedAt }) => (
                  <li key={code}>
                    <Link to={`/certificate/${code}`}>
                      <strong>{title}</strong>
                      <span>{score}% in the quiz, {new Date(issuedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Achievements */}
          <section>
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
              <FaMedal style={{ color: 'var(--color-warning)' }} /> Achievements
            </h2>
            <ul className="achievements">
              {achievements.map(({ title, now, goal }) => (
                <li key={title} className={now >= goal ? "earned" : ""}>
                  <FaMedal aria-hidden="true" />
                  <strong>{title}</strong>
                  <span>{now >= goal ? "Earned" : `${now} of ${goal}`}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
