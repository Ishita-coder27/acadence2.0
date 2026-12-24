import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { Navigate, Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";

export default function Login() {
  const { loginUser, token } = useContext(AuthContext);
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Client-side validation
    if (!form.email.trim()) {
      toast.error("Email is required");
      return;
    }
    
    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      toast.error("Invalid email format. Example: user@gmail.com");
      return;
    }
    
    if (!form.password.trim()) {
      toast.error("Password is required");
      return;
    }
    
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    
    setLoading(true);
    try {
      await loginUser(form.email, form.password);
      toast.success("Login successful!", { duration: 3000 });
    } catch (err) {
      const errorMessage = err.response?.data?.message;
      
      // Detailed error messages
      if (errorMessage?.toLowerCase().includes('user not found') || errorMessage?.toLowerCase().includes('does not exist')) {
        toast.error("Account not found. Please sign up first.");
      } else if (errorMessage?.toLowerCase().includes('invalid') && errorMessage?.toLowerCase().includes('password')) {
        toast.error("Incorrect password. Please try again.");
      } else if (errorMessage?.toLowerCase().includes('invalid') && errorMessage?.toLowerCase().includes('credentials')) {
        toast.error("Invalid email or password");
      } else {
        toast.error(errorMessage || "Login failed. Please check your credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Signing in (or already being signed in) continues to the page they wanted.
  if (token) return <Navigate to={location.state?.from || "/dashboard"} replace />;

  return (
    <div className="min-h-screen flex items-center justify-center pt-24" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      <form
        onSubmit={handleSubmit}
        className="p-8 rounded-xl w-full max-w-md shadow-custom-xl border"
        style={{
          backgroundColor: 'var(--color-bg-elevated)',
          borderColor: 'var(--color-border-light)'
        }}
      >
        <h2 className="text-3xl font-bold mb-6 text-center" style={{ color: 'var(--color-text-primary)' }}>
        Login/Signup
        </h2>
        <p className="text-center mb-6" style={{ color: 'var(--color-text-secondary)' }}>
        Continue your learning journey
        </p>
        
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>
            Email Address
          </label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email address"
            className="w-full p-3 rounded-lg border outline-none transition-all"
            style={{
              backgroundColor: 'var(--color-bg-primary)',
              borderColor: 'var(--color-border-medium)',
              color: 'var(--color-text-primary)'
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--color-primary)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--color-border-medium)'}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="mb-6">
          <label className="block mb-2 text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>
            Password
          </label>
          <input
            type="password"
            name="password"
            placeholder="••••••••"
            className="w-full p-3 rounded-lg border outline-none transition-all"
            style={{
              backgroundColor: 'var(--color-bg-primary)',
              borderColor: 'var(--color-border-medium)',
              color: 'var(--color-text-primary)'
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--color-primary)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--color-border-medium)'}
            onChange={handleChange}
            required
          />
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg font-medium transition-all shadow-custom-sm"
          style={{
            backgroundColor: loading ? 'var(--color-text-muted)' : 'var(--color-primary)',
            color: 'var(--color-text-inverse)'
          }}
          onMouseEnter={(e) => {
            if (!loading) e.currentTarget.style.backgroundColor = 'var(--color-primary-hover)';
          }}
          onMouseLeave={(e) => {
            if (!loading) e.currentTarget.style.backgroundColor = 'var(--color-primary)';
          }}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        {/* Forgot Password Link */}
        <div className="text-center mt-4">
          <Link
            to="/forgot-password"
            className="text-sm transition-colors"
            style={{ color: 'var(--color-text-secondary)' }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--color-primary)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--color-text-secondary)'}
          >
            Forgot your password?
          </Link>
        </div>
        
        <p className="mt-6 text-center text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          Don't have an account?{" "}
          <Link to="/signup" state={location.state} className="font-medium" style={{ color: 'var(--color-primary)' }}>
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}
