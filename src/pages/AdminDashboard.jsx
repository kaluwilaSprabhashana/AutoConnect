
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase/config";
import "./Admin.css";

function AdminDashboard() {
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin-login");
        return;
      }

      try {
        const userSnap = await getDoc(doc(db, "users", user.uid));

        if (!userSnap.exists() || userSnap.data().role !== "admin") {
          await signOut(auth);
          navigate("/admin-login");
        }
      } catch (error) {
        console.error("Admin verification failed:", error);
        await signOut(auth);
        navigate("/admin-login");
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin-login");
  };

  const sections = [
    "Manage Users",
    "Verify Mechanics",
    "Verify Companies",
    "Manage Services",
    "Emergency Requests",
    "Complaints",
    "Reviews",
    "Transactions",
    "Reports",
    "System Settings"
  ];

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <h2>AutoConnect</h2>
        <p>Admin Panel</p>

        <nav>
          {sections.map((section) => (
            <button key={section} type="button">
              {section}
            </button>
          ))}
        </nav>

        <button onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header>
          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage and monitor AutoConnect.</p>
          </div>
          <span>Administrator</span>
        </header>

        <section className="admin-welcome">
          <h2>Welcome to AutoConnect Admin</h2>
          <p>
            Manage users, service providers, requests and
            other platform activities from one place.
          </p>
        </section>

        <section className="admin-cards">
          {sections.map((section) => (
            <div className="admin-card" key={section}>
              <h3>{section}</h3>
              <p>Manage {section.toLowerCase()}</p>
              <button type="button">Open</button>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
