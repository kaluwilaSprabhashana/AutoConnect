
import { Link } from "react-router-dom";

function AdminHome() {
  const cards = [
    { title: "Manage Users", path: "/admin/users", icon: "👥" },
    { title: "Verify Mechanics", path: "/admin/mechanics", icon: "🔧" },
    { title: "Verify Companies", path: "/admin/companies", icon: "🏢" },
    { title: "Manage Services", path: "/admin/services", icon: "⚙️" },
    { title: "Emergency Requests", path: "/admin/emergencies", icon: "🚨" },
    { title: "Complaints", path: "/admin/complaints", icon: "📢" },
    { title: "Reviews", path: "/admin/reviews", icon: "⭐" },
    { title: "Transactions", path: "/admin/transactions", icon: "💳" },
    { title: "Reports", path: "/admin/reports", icon: "📊" },
    { title: "Settings", path: "/admin/settings", icon: "⚙️" },
  ];

  return (
    <div>
      <div className="admin-topbar">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Welcome to AutoConnect Administration</p>
        </div>
        <span className="admin-badge">Administrator</span>
      </div>

      <div className="admin-welcome">
        <h2>Welcome to AutoConnect!</h2>
        <p>
          Monitor and manage vehicle owners, mechanics,
          service companies and platform activities.
        </p>
      </div>

      <h2 className="section-heading">Administration Modules</h2>

      <div className="admin-cards">
        {cards.map((card) => (
          <Link to={card.path} className="admin-card" key={card.title}>
            <span className="admin-card-icon">{card.icon}</span>
            <h3>{card.title}</h3>
            <p>Open and manage this section</p>
            <span className="admin-card-link">View Section →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default AdminHome;
