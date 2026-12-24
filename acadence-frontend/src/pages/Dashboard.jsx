import React, { useEffect, useState, useContext, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import axios from "axios";
import API_BASE_URL from "../config";
import ChatbotFloating from "../components/ChatbotFloating";
import { AuthContext } from "../context/AuthContext";
import ActivityGrid from "../components/ActivityGrid";
import Headline from "../suite/Headline";
import { celebrate } from "../suite/suite";
import Recommendations from "../components/Recommendations";
import TodayCard from "../components/TodayCard";
import { thisWeek } from "../lib/week";

// ✅ Import Icons
import { FaStar, FaBookOpen } from "react-icons/fa";

const APPS = [
  { id: "codevanta", title: "Codevanta", text: "75 interview problems, solo or live with a friend", action: "Solve one" },
  { id: "voca", title: "Voca AI", text: "Mock interviews with an interviewer who asks back", action: "Start talking" },
  { id: "resume", title: "Resume Lab", text: "See how your resume matches a real job", action: "Check my resume" },
];

export default function Dashboard() {
  const { user, refreshUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    points: 0,
    completed: 0,
  });
  const [progress, setProgress] = useState(0);
  const [recentCourses, setRecentCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [streakData, setStreakData] = useState({
    current: 0,
    longest: 0,
    activityLog: []
  });
  const [recs, setRecs] = useState([]);
  const [recsLoading, setRecsLoading] = useState(false);
  const previousStreakRef = useRef(0);
  const [animatedProgress, setAnimatedProgress] = useState(0);

  // AI-powered suggestions for what to learn next
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    let active = true;
    setRecsLoading(true);
    axios
      .get(`${API_BASE_URL}/api/recommendations`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => active && setRecs(data))
      .catch((error) => console.error("Error fetching recommendations:", error.message))
      .finally(() => active && setRecsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Function to fetch stats
  const fetchUserStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const userId = user?.id || user?._id;
      
      console.log("🔍 Dashboard - Fetching user stats...");
      console.log("User object:", user);
      console.log("User ID:", userId);
      console.log("Token exists:", !!token);
      
      if (userId && token) {
        // Fetch user data for points
        console.log("📡 Fetching user data from:", `${API_BASE_URL}/api/users/${userId}`);
        const userResponse = await axios.get(
          `${API_BASE_URL}/api/users/${userId}`,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        console.log("✅ User data received:", userResponse.data);
        console.log("Total Points:", userResponse.data.totalPoints);

        // Fetch user's courses
        console.log("📡 Fetching courses...");
        const coursesResponse = await axios.get(
          `${API_BASE_URL}/api/courses/user`,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        console.log("✅ Courses received:", coursesResponse.data);

        // Calculate total completed lessons and total lessons
        let totalCompleted = 0;
        let totalLessons = 0;
        
        for (const course of coursesResponse.data) {
          totalCompleted += course.completedLessons || 0;
          totalLessons += course.totalLessons || 0;
        }

        console.log("📊 Calculated stats:");
        console.log("- Total completed lessons:", totalCompleted);
        console.log("- Total lessons:", totalLessons);

        // Calculate progress percentage
        const progressPercentage = totalLessons > 0 
          ? Math.round((totalCompleted / totalLessons) * 100) 
          : 0;
        
        const newStats = {
          points: userResponse.data.totalPoints || 0,
          completed: totalCompleted,
        };
        
        console.log("✅ Setting stats:", newStats);
        setStats(newStats);
        
        // Set streak data from user response
        setStreakData({
          current: userResponse.data.currentStreak || 0,
          longest: userResponse.data.longestStreak || 0,
          activityLog: userResponse.data.activityLog || []
        });
        
        // Set recent courses for display
        setRecentCourses(coursesResponse.data);

        console.log("✅ Setting progress:", progressPercentage);
        setProgress(progressPercentage);
      } else {
        console.warn("⚠️ Missing userId or token");
      }
    } catch (error) {
      console.error("❌ Error fetching user stats:", error);
      console.error("Error response:", error.response?.data);
    } finally {
      setLoading(false);
    }
  };

  // Fetch user stats on mount and when user changes
  useEffect(() => {
    if (user) {
      fetchUserStats();
      
      // Also refresh user context data to get latest streak info
      if (refreshUser) {
        refreshUser();
      }
    } else {
      console.warn("⚠️ No user object available");
      setLoading(false);
    }
  }, [user?.id, user?.totalPoints]); // Watch for ID and totalPoints changes

  // Add visibility change listener to refresh when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && user) {
        console.log("📱 Tab became visible, refreshing stats and user data...");
        fetchUserStats();
        if (refreshUser) {
          refreshUser();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, refreshUser]);

  // Periodic refresh to catch streak updates (every 30 seconds when page is active)
  useEffect(() => {
    if (!user) return;
    
    const intervalId = setInterval(() => {
      if (!document.hidden) {
        console.log("🔄 Periodic refresh - updating stats and streaks...");
        fetchUserStats();
        if (refreshUser) {
          refreshUser();
        }
      }
    }, 30000); // 30 seconds
    
    return () => clearInterval(intervalId);
  }, [user, refreshUser]);

  // Check for streak milestones and trigger confetti
  useEffect(() => {
    const currentStreak = streakData.current || 0;
    const previousStreak = previousStreakRef.current;

    // Milestone thresholds
    const milestones = [3, 7, 14, 30, 50, 100];
    
    if (currentStreak > previousStreak) {
      // Check if we just hit a milestone
      const hitMilestone = milestones.some(
        milestone => currentStreak >= milestone && previousStreak < milestone
      );
      
      if (hitMilestone) {
        console.log(`🎉 Streak milestone reached: ${currentStreak} days!`);
        celebrate();
      }
    }

    previousStreakRef.current = currentStreak;
  }, [streakData.current]);

  // Animate progress ring with easing
  useEffect(() => {
    if (progress === 0) {
      setAnimatedProgress(0);
      return;
    }

    const duration = 1500; // 1.5 seconds
    const steps = 60;
    const stepValue = progress / steps;
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const easeOutQuart = 1 - Math.pow(1 - currentStep / steps, 4);
      const newProgress = easeOutQuart * progress;
      
      setAnimatedProgress(newProgress);

      if (currentStep >= steps) {
        clearInterval(timer);
        setAnimatedProgress(progress);
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [progress]);

  // Get motivational message based on streak
  const getStreakMessage = (streak) => {
    if (streak === 0) return "Start your learning journey today!";
    if (streak < 3) return "Great start! Keep it up!";
    if (streak < 7) return "You're on fire!";
    if (streak < 14) return "Amazing consistency!";
    if (streak < 30) return "Unstoppable! Keep going!";
    return "Legendary streak!";
  };

  // Refresh stats every time the dashboard becomes visible
  useEffect(() => {
    const handleFocus = () => {
      console.log("👁 Window focused - refreshing stats...");
      if (user) {
        fetchUserStats();
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [user]);

  // Also refresh when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && user) {
        console.log("🔄 Tab visible - refreshing stats...");
        fetchUserStats();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user]);

  const week = thisWeek(streakData.activityLog);
  const badges = user?.badges || {};

  return (
    <div className="p-6 relative">
      <header className="dash-hello">
        <suite-signal mood={streakData.current > 0 ? "happy" : "idle"} style={{ "--size": "112px" }} aria-hidden="true" />
        <div>
          <h1 className="s-display"><Headline>{`Hi ${user?.name?.split(" ")[0] || "there"}, ${streakData.current > 0 ? "you're on a roll" : "ready to start?"}`}</Headline></h1>
          <p>{getStreakMessage(streakData.current)}</p>
        </div>
      </header>

      <TodayCard />

      {/* Stats Section */}
      <section className="grid grid-cols-2 gap-5 mb-8">
        <div className="rounded-lg p-5 shadow-md bg-elevated border border-light">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Learning Points</h3>
            <FaStar className="text-lg" style={{ color: 'var(--color-warning)' }} />
          </div>
          <div className="text-3xl font-bold" style={{ color: 'var(--color-warning)' }}>
            <count-up value={user?.totalPoints || stats.points || 0} />
          </div>
          <p className="text-xs mt-1" style={{ color: 'var(--color-text-tertiary)' }}>Total earned</p>
        </div>

        <div className="rounded-lg p-5 shadow-md bg-elevated border border-light">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Lessons Completed</h3>
            <FaBookOpen className="text-lg" style={{ color: 'var(--color-success)' }} />
          </div>
          <div className="flex items-center gap-4">
            <div style={{ width: 60, height: 60 }}>
              <CircularProgressbar
                value={animatedProgress}
                text={`${Math.round(animatedProgress)}%`}
                styles={buildStyles({
                  textColor: 'var(--color-text-primary)',
                  pathColor: 'var(--color-success)',
                  trailColor: 'var(--color-bg-tertiary)',
                  textSize: '16px',
                  pathTransitionDuration: 0.5
                })}
              />
            </div>
            <div>
              <div className="text-2xl font-bold" style={{ color: 'var(--color-success)' }}>
                <count-up value={stats.completed} />
              </div>
              <p className="text-xs" style={{ color: 'var(--color-text-tertiary)' }}>lessons done</p>
            </div>
          </div>
        </div>
      </section>

      <section className="dash-apps s-stagger" aria-label="Your apps">
        {APPS.map(({ id, title, text, action }) => (
          <Link key={id} to={`/open/${id}`} className="dash-app s-trace" style={{ "--c": `var(--app-${id})` }}>
            <span className="s-display">{title}</span>
            <span>{text}</span>
            <span>{action}</span>
          </Link>
        ))}
      </section>

      <div className="dash-panels">
        <section>
          <h2>Your last months</h2>
          <ActivityGrid activityLog={streakData.activityLog} />
          <p className="dash-best">{streakData.current} day streak. Your best is {streakData.longest}.</p>
        </section>

        <section>
          <h2>This week</h2>
          <ul className="goals">
            {[["Finish 5 lessons", week.lessons, 5], ["Earn 100 points", week.points, 100], ["Study 7 days in a row", streakData.current, 7]].map(([goal, now, target]) => (
              <li key={goal}>
                <span>{goal}</span>
                <span>{Math.min(now, target)}/{target}</span>
                <span className="s-meter" aria-hidden="true"><span style={{ width: `${Math.min(1, now / target) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Continue learning</h2>
          {recentCourses.length === 0 ? (
            <p className="s-muted">No courses yet. <Link to="/dashboard/allcourses">Make your first course</Link></p>
          ) : (
            <ul className="course-links">
              {recentCourses.slice(0, 4).map(({ _id, title, completedLessons = 0, totalLessons = 0 }) => (
                <li key={_id}>
                  <Link to={`/course/${_id}`}>
                    <strong>{title}</strong>
                    <span>{completedLessons} of {totalLessons} lessons</span>
                    <span className="s-meter" aria-hidden="true"><span style={{ width: `${totalLessons ? (completedLessons / totalLessons) * 100 : 0}%` }} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2>Badges</h2>
          <ul className="badge-list">
            {[
              ["First course", "Make a course", recentCourses.length > 0],
              ["Week streak", "Study 7 days in a row", streakData.longest >= 7],
              ["Ten lessons", "Finish 10 lessons", stats.completed >= 10],
              ["Century", "Earn 100 points", stats.points >= 100],
              ["Early bird", "Finish lessons before 9 am on 3 days", badges.earlyBird],
              ["Perfectionist", "Score 100% in a quiz", badges.perfectionist],
            ].map(([name, how, earned], i) => (
              <li key={name} className={earned ? "earned" : ""} style={{ "--i": i }}>
                <strong>{name}</strong>
                <span>{earned ? "Earned" : how}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {(recsLoading || recs.length > 0) && (
        <section className="mt-6 rounded-2xl shadow-custom-xl p-6 bg-elevated border border-light">
          <h3 className="text-primary text-xl font-semibold mb-4">Recommended for you</h3>
          <Recommendations
            items={recs}
            loading={recsLoading}
            onStart={(course) => navigate('/dashboard/allcourses', { state: { suggestion: course } })}
          />
        </section>
      )}

      {/* Floating Chatbot */}
      <ChatbotFloating />
    </div>
  );
}

/* ✅ StatCard with Icon */
function StatCard({ title, value, icon }) {
  return (
    <div className="rounded-xl p-5 shadow-custom-lg bg-elevated border border-light hover:shadow-custom-xl transition-all duration-300 flex flex-col items-center justify-center gap-2 hover:-translate-y-0.5">
      <div className="p-3 rounded-full" style={{ backgroundColor: 'var(--color-bg-tertiary)' }}>{icon}</div>
      <div className="text-3xl font-bold text-primary">{value}</div>
      <div className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>{title}</div>
    </div>
  );
}
