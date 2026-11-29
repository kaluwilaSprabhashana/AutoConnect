import { useState, useMemo, useRef, useEffect } from "react";
import "./DashboardLayout.css";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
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
  User,
  ChevronDown,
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
  searchItems = [],
  notifications = [],
  onNotificationsOpen,
  onViewAllNotifications,
  userName = "My Account",
  userRole = "Vehicle Owner",
  userEmail = "",
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // NEW: mobile drawer
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const profileRef = useRef(null);

  useEffect(() => {
    function onDoc(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  // NEW: close drawer on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  // NEW: lock body scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  // NEW: ESC closes the drawer
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  const filteredSearch = useMemo(() => {
    const t = searchTerm.trim().toLowerCase();
    if (!t) return searchItems;
    return searchItems.filter((i) => i.label.toLowerCase().includes(t));
  }, [searchItems, searchTerm]);

  const initials = (userName || "AC")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const toggleSearch = () => {
    setSearchOpen((v) => !v);
    setBellOpen(false);
    setProfileOpen(false);
    setSearchTerm("");
  };

  const toggleBell = () => {
    setBellOpen((v) => !v);
    setSearchOpen(false);
    setProfileOpen(false);
    if (!bellOpen && onNotificationsOpen) onNotificationsOpen();
  };

  const toggleProfile = () => {
    setProfileOpen((v) => !v);
    setSearchOpen(false);
    setBellOpen(false);
  };

  const handleSearchPick = (path) => {
    navigate(path);
    setSearchOpen(false);
    setSearchTerm("");
  };

  return (
    <div className="dashboard-shell">
      {/* soft animated background */}
      <div className="dashboard-bg" aria-hidden="true">
        <span className="bg-glow bg-glow-a" />
        <span className="bg-glow bg-glow-b" />
        <span className="bg-glow bg-glow-c" />
      </div>

      {/* NEW: backdrop behind the drawer */}
      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* NEW: sidebar-open class controls the slide */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <Link
          to="/"
          className="brand"
          onClick={() => setSidebarOpen(false)}
        >
          <span className="brand-icon">
            <CarFront size={23} />
          </span>
          <span>
            AUTO<span className="brand-accent">CONNECT</span>
          </span>
        </Link>

        {/* NEW: close (X) shown only on mobile */}
        <button
          type="button"
          className="sidebar-close"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
        >
          <X size={20} />
        </button>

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
                onClick={() => setSidebarOpen(false)}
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
            {/* NEW: hamburger actually opens the drawer */}
            <button
              className="mobile-menu"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={21} />
            </button>

            <div className="breadcrumb">
              AutoConnect <span>/</span> Workspace
            </div>
          </div>

          <div className="topbar-actions">
            {/* SEARCH — existing icon */}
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

            {/* BELL — existing icon */}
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

            {/* PROFILE DROPDOWN */}
            <div className="profile-wrap" ref={profileRef}>
              <button
                className="profile-mini"
                onClick={toggleProfile}
                aria-label="Open profile menu"
              >
                <div className="avatar">{initials}</div>
                <div className="profile-info">
                  <strong>{userName}</strong>
                  <span>{userRole}</span>
                </div>
                <ChevronDown
                  size={15}
                  className={`profile-chevron ${
                    profileOpen ? "open" : ""
                  }`}
                />
              </button>

              {profileOpen && (
                <div className="profile-menu">
                  <div className="profile-menu-head">
                    <div className="avatar avatar-lg">{initials}</div>
                    <div>
                      <strong>{userName}</strong>
                      <span>{userRole}</span>
                      {userEmail && (
                        <span className="profile-menu-email">
                          {userEmail}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="profile-menu-links">
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/owner-profile");
                      }}
                    >
                      <User size={15} /> My Account
                    </button>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/vehicles");
                      }}
                    >
                      <CarFront size={15} /> My Vehicles
                    </button>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/booking");
                      }}
                    >
                      <CalendarDays size={15} /> My Bookings
                    </button>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/owner-history");
                      }}
                    >
                      <LifeBuoy size={15} /> History
                    </button>
                  </div>

                  <Link
                    to="/login"
                    className="profile-menu-logout"
                    onClick={() => setProfileOpen(false)}
                  >
                    <LogOut size={15} /> Logout
                  </Link>
                </div>
              )}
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