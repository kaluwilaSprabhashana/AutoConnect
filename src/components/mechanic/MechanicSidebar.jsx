import {
  LayoutDashboard,
  UserRound,
  Wrench,
  Clock,
  ClipboardList,
  BriefcaseBusiness,
  CheckCircle,
  Wallet,
  LogOut,
} from "lucide-react";

import "./MechanicSidebar.css";

function MechanicSidebar({ activePage, setActivePage, onLogout }) {
  const menuItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "My Profile", icon: UserRound },
    { name: "My Skills", icon: Wrench },
    { name: "Availability", icon: Clock },
    { name: "Service Requests", icon: ClipboardList },
    { name: "My Jobs", icon: BriefcaseBusiness },
    { name: "Completed Jobs", icon: CheckCircle },
    { name: "Earnings", icon: Wallet },
  ];

  return (
    <aside className="mechanic-sidebar">
      <div className="mechanic-sidebar-logo">
        <h2>AutoConnect</h2>
        <p>Mechanic Portal</p>
      </div>

      <nav className="mechanic-sidebar-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={
                activePage === item.name
                  ? "mechanic-menu-item active"
                  : "mechanic-menu-item"
              }
              onClick={() => setActivePage(item.name)}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      <button className="mechanic-logout-button" onClick={onLogout}>
        <LogOut size={20} />
        <span>Logout</span>
      </button>
    </aside>
  );
}

export default MechanicSidebar;