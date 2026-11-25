import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, onSnapshot } from "firebase/firestore";
import {
  Users,
  Wrench,
  Building2,
  Settings,
  LifeBuoy,
  MessageSquareWarning,
  Star,
  CreditCard,
  BarChart3,
  Sliders,
  ShieldAlert,
  CalendarCheck,
} from "lucide-react";
import { db } from "../../firebase/config";
import "./AdminModules.css";

const MODULES = [
  { title: "Manage Users", desc: "View profiles, vehicles, bookings & disable/activate accounts.", path: "/admin/users", icon: Users },
  { title: "Verify Mechanics", desc: "Review mechanic skills, experience & approve applications.", path: "/admin/mechanics", icon: Wrench },
  { title: "Verify Companies", desc: "Approve registered service stations and company profiles.", path: "/admin/companies", icon: Building2 },
  { title: "Manage Services", desc: "Audit, edit, or remove station service listings across the platform.", path: "/admin/services", icon: Settings },
  { title: "Emergency Requests", desc: "Monitor live roadside emergencies, urgency & mechanic dispatch.", path: "/admin/emergencies", icon: LifeBuoy },
  { title: "Complaints", desc: "Track user complaints, respond, and mark cases resolved.", path: "/admin/complaints", icon: MessageSquareWarning },
  { title: "Reviews", desc: "Moderate ratings and feedback for mechanics and service stations.", path: "/admin/reviews", icon: Star },
  { title: "Transactions", desc: "Track service payments, refunds, and export financial records.", path: "/admin/transactions", icon: CreditCard },
  { title: "Reports", desc: "View real-time platform analytics and download CSV reports.", path: "/admin/reports", icon: BarChart3 },
  { title: "Settings", desc: "Configure platform rules, commission rates & maintenance mode.", path: "/admin/settings", icon: Sliders },
];

function AdminHome() {
  const [counts, setCounts] = useState({
    users: 0,
    pendingProviders: 0,
    activeEmergencies: 0,
    bookings: 0,
  });

  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => {
      const list = snap.docs.map((d) => d.data());
      const pending = list.filter(
        (u) =>
          ["mechanic", "company", "station"].includes(u.role) &&
          (u.verificationStatus || "pending") === "pending"
      ).length;

      setCounts((prev) => ({
        ...prev,
        users: list.length,
        pendingProviders: pending,
      }));
    });

    const unsubEmergencies = onSnapshot(collection(db, "emergencyRequests"), (snap) => {
      const active = snap.docs.filter((d) =>
        ["pending", "accepted", "in-progress"].includes(d.data().status || "pending")
      ).length;
      setCounts((prev) => ({ ...prev, activeEmergencies: active }));
    });

    const unsubBookings = onSnapshot(collection(db, "bookings"), (snap) => {
      setCounts((prev) => ({ ...prev, bookings: snap.size }));
    });

    return () => {
      unsubUsers();
      unsubEmergencies();
      unsubBookings();
    };
  }, []);

  return (
    <div className="adm-page">
      <div className="admin-welcome" style={{ margin: 0 }}>
        <h2>Welcome to AutoConnect!</h2>
        <p>Monitor and manage vehicle owners, mechanics, service companies, and platform activities.</p>
      </div>

      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top">
            <span>Total Users</span>
            <Users size={18} />
          </div>
          <strong>{counts.users}</strong>
          <small>All registered accounts</small>
        </div>

        <div className="adm-stat-card">
          <div className="adm-stat-top">
            <span>Pending Verifications</span>
            <ShieldAlert size={18} />
          </div>
          <strong>{counts.pendingProviders}</strong>
          <small>Mechanics & companies awaiting review</small>
        </div>

        <div className="adm-stat-card">
          <div className="adm-stat-top">
            <span>Active Emergencies</span>
            <LifeBuoy size={18} />
          </div>
          <strong>{counts.activeEmergencies}</strong>
          <small>Pending, accepted, or in-progress</small>
        </div>

        <div className="adm-stat-card">
          <div className="adm-stat-top">
            <span>Total Bookings</span>
            <CalendarCheck size={18} />
          </div>
          <strong>{counts.bookings}</strong>
          <small>All service appointments</small>
        </div>
      </div>

      <h2 className="section-heading" style={{ marginBottom: 0 }}>
        Administration Modules
      </h2>

      <section className="admin-cards">
        {MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link to={mod.path} className="admin-card" key={mod.path}>
              <div className="admin-card-icon" style={{ marginBottom: 10, color: "#e0a526" }}>
                <Icon size={26} />
              </div>
              <h3 style={{ margin: "0 0 8px" }}>{mod.title}</h3>
              <p style={{ margin: "0 0 14px", fontSize: 13 }}>{mod.desc}</p>
              <span className="admin-card-link">View Section →</span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}

export default AdminHome;