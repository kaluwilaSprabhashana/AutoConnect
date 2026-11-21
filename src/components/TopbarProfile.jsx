import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Search, Bell, ChevronDown, LogOut 
} from "lucide-react";
import { signOut } from "firebase/auth";
import { auth } from "../firebase/config";
import "./TopbarProfile.css";

function TopbarProfile({ 
  userName = "My Account", 
  userRole = "User", 
  menuItems = [], 
  onNavigate 
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  const handleItemClick = (item) => {
    if (item.path) {
      navigate(item.path); // For URL-based routing (Owner dashboard)
    } else if (item.page && onNavigate) {
      onNavigate(item.page); // For state-based routing (Mechanic/Station dashboards)
    }
    setDropdownOpen(false);
  };

  return (
    <div className="topbar-profile-wrapper" ref={dropdownRef}>
      <button className="topbar-icon-btn"><Search size={20} /></button>

      <button className="topbar-icon-btn" style={{ position: "relative" }}>
        <Bell size={20} />
        <span className="topbar-badge">8</span>
      </button>

      <div 
        className={`topbar-profile-btn ${dropdownOpen ? "active" : ""}`} 
        onClick={() => setDropdownOpen(!dropdownOpen)}
      >
        <div className="topbar-avatar">{initials}</div>
        <div className="topbar-user-info">
          <span className="topbar-user-name">{userName}</span>
          <span className="topbar-user-role">{userRole}</span>
        </div>
        <ChevronDown size={18} className={`topbar-chevron ${dropdownOpen ? "open" : ""}`} />
      </div>

      {dropdownOpen && (
        <div className="topbar-dropdown-menu">
          <div className="dropdown-header">
            <div className="dropdown-header-avatar">{initials}</div>
            <div className="dropdown-header-info">
              <span className="dropdown-header-name">{userName}</span>
              <span className="dropdown-header-role">{userRole}</span>
            </div>
          </div>

          <div className="dropdown-items">
            {menuItems.map((item, index) => (
              <button 
                key={index} 
                className="dropdown-item" 
                onClick={() => handleItemClick(item)}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </div>

          <div className="dropdown-footer">
            <button className="dropdown-item logout" onClick={handleLogout}>
              <LogOut size={18} /> Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TopbarProfile;