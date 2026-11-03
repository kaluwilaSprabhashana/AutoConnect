import "./DashboardLayout.css";
import { NavLink, Link } from "react-router-dom";
import {
  CarFront,
  LayoutDashboard,
  CalendarDays,
  Wrench,
  LifeBuoy,
  ClipboardList,
  Users,
  Building2,
  FileText,
  Settings,
  Bell,
  LogOut,
  Search,
  Menu
} from "lucide-react";

const icons = {
  dashboard: LayoutDashboard,
  vehicles: CarFront,
  bookings: CalendarDays,
  services: Wrench,
  emergency: LifeBuoy,
  jobs: ClipboardList,
  users: Users,
  company: Building2,
  invoices: FileText,
  settings: Settings
};

function DashboardLayout({ title, subtitle, navItems = [], children }) {
  return (
    <div className="dashboard-shell">

      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <CarFront size={23} />
          </span>
          <span>
            AUTO<span className="brand-accent">CONNECT</span>
          </span>
        </Link>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = icons[item.icon] || LayoutDashboard;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path.endsWith("dashboard")}
                className={({ isActive }) =>
                  isActive ? "nav-item active" : "nav-item"
                }
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className="online-dot"></span>
            All systems operational
          </div>

          <Link to="/login" className="nav-item logout-link">
            <LogOut size={19} />
            <span>Logout</span>
          </Link>
        </div>
      </aside>

      <main className="dashboard-main">

        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" aria-label="Menu">
              <Menu size={21} />
            </button>

            <div className="breadcrumb">
              AutoConnect <span>/</span> Workspace
            </div>
          </div>

          <div className="topbar-actions">
            <button className="icon-button" aria-label="Search">
              <Search size={19} />
            </button>

            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
            </button>

            <div className="profile-mini">
              <div className="avatar">AC</div>
              <div className="profile-info">
                <strong>My Account</strong>
                <span>Dashboard</span>
              </div>
            </div>
          </div>
        </header>

        <section className="dashboard-content">

          <div className="page-heading">
            <div>
              <div className="eyebrow">AUTOMOTIVE SERVICE PLATFORM</div>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
          </div>

          {children}

        </section>
      </main>
    </div>
  );
}

export default DashboardLayout;
