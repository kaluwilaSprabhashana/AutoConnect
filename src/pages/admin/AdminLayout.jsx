
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../../firebase/config";
import ".././Admin.css";

function AdminLayout() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin-login", { replace: true });
        setChecking(false);
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));

        if (!userDoc.exists() || userDoc.data().role !== "admin") {
          await signOut(auth);
          navigate("/admin-login", { replace: true });
        }
      } catch (error) {
        console.error(error);
        await signOut(auth);
        navigate("/admin-login", { replace: true });
      } finally {
        setChecking(false);
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin-login");
  };

  const menu = [
    { name: "Dashboard", path: "/admin", icon: "🏠" },
    { name: "Manage Users", path: "/admin/users", icon: "👥" },
    { name: "Verify Mechanics", path: "/admin/mechanics", icon: "🔧" },
    { name: "Verify Companies", path: "/admin/companies", icon: "🏢" },
    { name: "Manage Services", path: "/admin/services", icon: "⚙️" },
    { name: "Emergency Requests", path: "/admin/emergencies", icon: "🚨" },
    { name: "Complaints", path: "/admin/complaints", icon: "📢" },
    { name: "Reviews", path: "/admin/reviews", icon: "⭐" },
    { name: "Transactions", path: "/admin/transactions", icon: "💳" },
    { name: "Reports", path: "/admin/reports", icon: "📊" },
    { name: "Settings", path: "/admin/settings", icon: "⚙️" },
  ];

  if (checking) {
    return <div className="admin-loading">Checking administrator access...</div>;
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2>AutoConnect</h2>
        <p className="sidebar-subtitle">ADMIN PANEL</p>

        <nav>
          {menu.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                isActive ? "admin-nav-link active" : "admin-nav-link"
              }
            >
              <span>{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="admin-content">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
