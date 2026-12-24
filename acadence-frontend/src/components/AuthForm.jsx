import { useContext, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

/** The login and signup pages. `mode` is "login" or "signup". */
export default function AuthForm({ mode }) {
  const { loginUser, signup, token } = useContext(AuthContext);
  const location = useLocation();
  const joining = mode === "signup";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // Signing in (or already being signed in) continues to the page they wanted.
  if (token) return <Navigate to={location.state?.from || "/dashboard"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    if (joining && name.length < 2) return setError("Please enter your name.");
    if (!EMAIL.test(email)) return setError("Please enter a valid email address.");
    if (form.password.length < MIN_PASSWORD) return setError(`Your password needs at least ${MIN_PASSWORD} characters.`);

    setError("");
    setLoading(true);
    try {
      await (joining ? signup(name, email, form.password) : loginUser(email, form.password));
    } catch (err) {
      setError(err.response?.data?.message || "We couldn't reach the server. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="auth pt-[84px]">
      <suite-signal mood={error ? "sad" : loading ? "think" : "idle"} style={{ "--size": "88px" }} aria-hidden="true" />
      <form onSubmit={submit} noValidate>
        <h1 className="s-display">{joining ? "Nice to meet you" : "Welcome back"}</h1>
        {joining && <label>Name<input value={form.name} onChange={set("name")} autoComplete="name" /></label>}
        <label>Email<input type="email" value={form.email} onChange={set("email")} autoComplete="email" /></label>
        <label>
          Password
          <input type="password" value={form.password} onChange={set("password")} autoComplete={joining ? "new-password" : "current-password"} />
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="s-btn" disabled={loading}>{loading ? "One moment..." : joining ? "Create account" : "Log in"}</button>
      </form>
      {!joining && <p><Link to="/forgot-password">Forgot your password?</Link></p>}
      <p>
        {joining ? "Already have an account? " : "New here? "}
        <Link to={joining ? "/login" : "/signup"} state={location.state}>{joining ? "Log in" : "Create an account"}</Link>
      </p>
    </main>
  );
}
