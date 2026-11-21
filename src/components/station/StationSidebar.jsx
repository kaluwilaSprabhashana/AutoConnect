import {
  LayoutDashboard,
  Building2,
  Wrench,
  Clock,
  BriefcaseBusiness,
  History,
  LogOut,
  CalendarCheck,
  CalendarDays,
} from "lucide-react";

import "./StationSidebar.css";

function StationSidebar({ activePage, setActivePage, onLogout }) {
  const menuItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Company Profile", icon: Building2 },
    { name: "Our Services", icon: Wrench },
    { name: "Availability", icon: Clock },
    { name: "Booking Requests", icon: CalendarCheck },
    { name: "Booking History", icon: CalendarDays }, // 👈 NEW
    { name: "Current Jobs", icon: BriefcaseBusiness },
    { name: "Job History", icon: History },
  ];

  return (
    <aside className="station-sidebar">
      <div className="station-sidebar-logo">
        <h2>AutoConnect</h2>
        <p>Station Portal</p>
      </div>

      <nav className="station-sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.name}
              className={
                activePage === item.name
                  ? "station-menu-item active"
                  : "station-menu-item"
              }
              onClick={() => setActivePage(item.name)}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <button className="station-logout-button" onClick={onLogout}>
        <LogOut size={20} />
        <span>Logout</span>
      </button>
    </aside>
  );
}

export default StationSidebar;