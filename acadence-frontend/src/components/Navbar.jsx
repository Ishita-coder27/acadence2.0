import { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaChevronDown, FaFire } from "react-icons/fa";
import toast from "react-hot-toast";
import { AuthContext } from "../context/AuthContext";
import logo from "../assets/logo.png";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, token, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const menu = useRef(null);

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => (e.key === "Escape" || !menu.current?.contains(e.target)) && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const handleLogout = () => {
    logout();
    toast.success("Logged out");
    navigate("/login");
  };

  // Sections live on the home page, so go there first if needed.
  const goToSection = (id) => {
    if (location.pathname !== "/") navigate("/");
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), location.pathname === "/" ? 0 : 150);
  };

  const streak = user?.currentStreak || 0;

  return (
    <header className="topbar">
      <Link to="/" className="topbar-brand">
        <img src={logo} alt="" />
        <span className="s-display">Acadence</span>
      </Link>

      {token ? (
        <div className="topbar-side">
          <span className="topbar-streak topbar-points" data-points><count-up value={user?.totalPoints || 0} /><small>points</small></span>
          <span className="topbar-streak" title={`${streak} day learning streak`}>
            <span className="streak-icon"><FaFire aria-hidden="true" /></span> {streak}
            <span className="sr-only">day streak</span>
          </span>
          <div className="topbar-menu" ref={menu}>
            <button onClick={() => setOpen(!open)} aria-label={`Account menu for ${user?.name || "you"}`} aria-expanded={open} aria-haspopup="menu">
              <img
                src={user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || "User")}&background=ffc53d&color=1b1729&bold=true&size=64`}
                alt=""
              />
              <span>{user?.name || "Account"}</span>
              <FaChevronDown aria-hidden="true" />
            </button>
            {open && (
              <div role="menu">
                <Link role="menuitem" to="/dashboard">Dashboard</Link>
                <Link role="menuitem" to="/dashboard/settings">Settings</Link>
                <button role="menuitem" onClick={handleLogout}>Log out</button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="topbar-side">
          <button className="topbar-link" onClick={() => goToSection("about")}>The apps</button>
          <button className="topbar-link" onClick={() => goToSection("contact")}>Contact</button>
          <Link to="/login" className="s-btn quiet small">Log in</Link>
          <Link to="/signup" className="s-btn small">Sign up</Link>
        </div>
      )}
    </header>
  );
}
