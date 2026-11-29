import { useState } from "react";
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
  Menu,
  X,
} from "lucide-react";

import "./StationSidebar.css";

function StationSidebar({ activePage, setActivePage, onLogout, isOpen, onClose }) {
  const menuItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Company Profile", icon: Building2 },
    { name: "Our Services", icon: Wrench },
    { name: "Availability", icon: Clock },
    { name: "Booking Requests", icon: CalendarCheck },
    { name: "Booking History", icon: CalendarDays },
    { name: "Current Jobs", icon: BriefcaseBusiness },
    { name: "Job History", icon: History },
  ];

  const handleItemClick = (name) => {
    setActivePage(name);
    if (onClose) onClose(); // Close mobile menu on click
  };

  return (
    <>
      {/* Dark overlay when menu is open on mobile */}
      {isOpen && (
        <div className="station-mobile-overlay" onClick={onClose}></div>
      )}

      {/* Sidebar */}
      <aside className={`station-sidebar ${isOpen ? "mobile-open" : ""}`}>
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
                onClick={() => handleItemClick(item.name)}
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
    </>
  );
}

export default StationSidebar;