// src/App.jsx
import { Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import AuthForm from "./components/AuthForm";
import ForgotPassword from "./pages/ForgotPassword";
import DashboardLayout from "./pages/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import AllCourses from "./pages/AllCourses";
import CourseDetails from "./pages/CourseDetails";
import Progress from "./pages/Progress";
import Settings from "./pages/Settings";
import OpenApp from "./pages/OpenApp";
import StudyPlan from "./pages/StudyPlan";
import Flashcards from "./pages/Flashcards";
import Friends from "./pages/Friends";
import Certificate from "./pages/Certificate";
import ProtectedRoute from "./components/ProtectedRoute";

// Forms where the app switcher would sit on top of the buttons
const TUCKED = ["/login", "/signup", "/forgot-password"];

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      {/* ✅ Navbar is always visible */}
      <Navbar />

      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthForm key="login" mode="login" />} />
        <Route path="/signup" element={<AuthForm key="signup" mode="signup" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/certificate/:code" element={<Certificate />} />
        <Route path="/open/:app" element={<ProtectedRoute><OpenApp /></ProtectedRoute>} />

        {/* ✅ Protected Course Details route (outside dashboard layout for full width) */}
        <Route
          path="/course/:courseId"
          element={
            <ProtectedRoute>
              <CourseDetails />
            </ProtectedRoute>
          }
        />
        
        {/* ✅ Protected Quiz route */}
        <Route
          path="/course/:courseId/quiz"
          element={
            <ProtectedRoute>
              <CourseDetails />
            </ProtectedRoute>
          }
        />

        {/* ✅ Protected Dashboard routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="courses" element={<Courses />} />
          <Route path="allcourses" element={<AllCourses />} />
          <Route path="plan" element={<StudyPlan />} />
          <Route path="cards" element={<Flashcards />} />
          <Route path="friends" element={<Friends />} />
          <Route path="progress" element={<Progress />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>

      <suite-dock app="acadence" tucked={TUCKED.includes(pathname) || undefined} />
      <Toaster position="top-right" toastOptions={{ duration: 3000, className: "suite-toast" }} />
    </>
  );
}
