import { useState } from "react";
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

function MechanicSidebar({ activePage, setActivePage, onLogout, isOpen, onClose }) {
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

  const handleItemClick = (name) => {
    setActivePage(name);
    if (onClose) onClose(); // Close mobile menu on click
  };

  return (
    <>
      {/* Dark overlay when menu is open on mobile */}
      {isOpen && (
        <div className="mechanic-mobile-overlay" onClick={onClose}></div>
      )}

      {/* Sidebar */}
      <aside className={`mechanic-sidebar ${isOpen ? "mobile-open" : ""}`}>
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
                onClick={() => handleItemClick(item.name)}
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
    </>
  );
}

export default MechanicSidebar;