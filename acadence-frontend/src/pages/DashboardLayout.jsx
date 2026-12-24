import { NavLink, Outlet, useLocation } from "react-router-dom";
import { HiBookOpen, HiCalendar, HiChartBar, HiCog, HiCollection, HiOutlineHome, HiSparkles, HiUserGroup } from "react-icons/hi";

const MENU = [
  { to: "/dashboard", label: "Home", icon: HiOutlineHome, end: true },
  { to: "/dashboard/plan", label: "Study plan", icon: HiCalendar },
  { to: "/dashboard/courses", label: "My courses", icon: HiBookOpen },
  { to: "/dashboard/allcourses", label: "Find courses", icon: HiSparkles },
  { to: "/dashboard/cards", label: "Flashcards", icon: HiCollection },
  { to: "/dashboard/friends", label: "Friends", icon: HiUserGroup },
  { to: "/dashboard/progress", label: "Progress", icon: HiChartBar },
  { to: "/dashboard/settings", label: "Settings", icon: HiCog },
];

export default function DashboardLayout() {
  const { pathname } = useLocation();
  return (
    <div className="shell">
      <nav className="shell-menu" aria-label="Acadence">
        {MENU.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="s-page" key={pathname}>
        <Outlet />
      </main>
    </div>
  );
}
