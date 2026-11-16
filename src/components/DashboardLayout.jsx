import { useState, useMemo } from "react";
import "./DashboardLayout.css";
import { NavLink, Link, useNavigate } from "react-router-dom";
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
  Menu,
  X,
  Clock,
  MapPin,
  CheckCircle,
  AlertTriangle,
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
  settings: Settings,
};

const STATUS_ICON = {
  pending: Clock,
  accepted: CheckCircle,
  tracking: MapPin,
  completed: CheckCircle,
  cancelled: AlertTriangle,
};

function DashboardLayout({
  title,
  subtitle,
  navItems = [],
  children,
  // optional extras for owner-side features
  searchItems = [],
  notifications = [],
  onNotificationsOpen,
  onViewAllNotifications,
}) {
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [bellOpen, setBellOpen] = useState(false);

  const filteredSearch = useMemo(() => {
    const t = searchTerm.trim().toLowerCase();
    if (!t) return searchItems;
    return searchItems.filter((item) =>
      item.label.toLowerCase().includes(t)
    );
  }, [searchItems, searchTerm]);

  const toggleSearch = () => {
    setSearchOpen((v) => !v);
    setBellOpen(false);
    setSearchTerm("");
  };

  const toggleBell = () => {
    setBellOpen((v) => !v);
    setSearchOpen(false);
    if (!bellOpen && onNotificationsOpen) onNotificationsOpen();
  };

  const handleSearchPick = (path) => {
    navigate(path);
    setSearchOpen(false);
    setSearchTerm("");
  };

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
            {/* SEARCH — existing icon, now functional */}
            <div className="topbar-popover-wrap">
              <button
                className="icon-button"
                aria-label="Search"
                onClick={toggleSearch}
              >
                <Search size={19} />
              </button>

              {searchOpen && (
                <div className="topbar-popover topbar-search-popover">
                  <div className="topbar-search-input">
                    <Search size={16} />
                    <input
                      autoFocus
                      type="text"
                      placeholder="Search pages..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <button onClick={toggleSearch} aria-label="Close">
                      <X size={14} />
                    </button>
                  </div>

                  <div className="topbar-search-results">
                    {filteredSearch.length === 0 ? (
                      <p className="topbar-empty">No matches</p>
                    ) : (
                      filteredSearch.map((r) => (
                        <button
                          key={r.path}
                          onClick={() => handleSearchPick(r.path)}
                        >
                          {r.label}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* BELL — existing icon, now functional */}
            <div className="topbar-popover-wrap">
              <button
                className="icon-button"
                aria-label="Notifications"
                onClick={toggleBell}
              >
                <Bell size={19} />
                {notifications.length > 0 && (
                  <span className="topbar-bell-dot">
                    {notifications.length}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="topbar-popover topbar-notif-popover">
                  <div className="topbar-notif-head">
                    <strong>Notifications</strong>
                    <button onClick={toggleBell}>
                      <X size={14} />
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <p className="topbar-empty" style={{ padding: "16px" }}>
                      No notifications yet.
                    </p>
                  ) : (
                    <ul>
                      {notifications.map((n) => {
                        const Icon = STATUS_ICON[n.status] || Clock;
                        return (
                          <li key={n.id}>
                            <span
                              className={`topbar-notif-status ${
                                n.status || "pending"
                              }`}
                            >
                              <Icon size={11} />
                              {n.status || "pending"}
                            </span>
                            <p>
                              <strong>{n.problem}</strong> — {n.location}
                            </p>
                            <span className="topbar-notif-time">
                              <Clock size={11} />
                              {n.createdAt?.toDate?.().toLocaleString() ||
                                "Just now"}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {onViewAllNotifications && (
                    <button
                      className="topbar-notif-all"
                      onClick={() => {
                        setBellOpen(false);
                        onViewAllNotifications();
                      }}
                    >
                      View emergency history
                    </button>
                  )}
                </div>
              )}
            </div>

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