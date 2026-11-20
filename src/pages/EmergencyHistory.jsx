import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, LifeBuoy, Clock, MapPin, CheckCircle, AlertTriangle } from "lucide-react";
import {
  collection, query, where, orderBy, onSnapshot,
} from "firebase/firestore";
import DashboardLayout from "../components/DashboardLayout";
import { db } from "../firebase/config";
import useCurrentUser from "../hooks/useCurrentUser";
import "./EmergencyHistory.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

const STATUS_ICON = {
  pending: Clock,
  accepted: CheckCircle,
  tracking: MapPin,
  completed: CheckCircle,
  cancelled: AlertTriangle,
};

function EmergencyHistory() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "emergencyRequests"),
      where("ownerId", "==", user.uid),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [user]);

  return (
    <DashboardLayout
      title="Emergency History"
      subtitle="All roadside assistance requests you have submitted."
      navItems={ownerNavigation}
    >
      <Link to="/owner-dashboard" className="back-link">
        <ArrowLeft size={15} /> Back to Dashboard
      </Link>

      {loading && <p className="ac-muted">Loading history...</p>}

      {!loading && items.length === 0 && (
        <div className="ac-card eh-empty">
          <LifeBuoy size={36} />
          <h3>No emergency requests yet</h3>
          <p>When you request roadside help, it will appear here.</p>
          <Link to="/emergency" className="ac-btn ac-btn-emergency">
            Request Emergency Help
          </Link>
        </div>
      )}

      <div className="eh-list">
        {items.map((it) => {
          const Icon = STATUS_ICON[it.status] || Clock;
          return (
            <button
              key={it.id}
              className="eh-card"
              onClick={() => navigate(`/emergency/${it.id}`)}
            >
              <div className="eh-card-icon">
                <LifeBuoy size={20} />
              </div>
              <div className="eh-card-body">
                <div className="eh-card-title-row">
                  <h3>{it.problem}</h3>
                  <span className={`eh-status ${it.status || "pending"}`}>
                    <Icon size={12} /> {it.status || "pending"}
                  </span>
                </div>
                <p className="eh-card-loc">
                  <MapPin size={13} /> {it.location}
                </p>
                <p className="eh-card-meta">
                  <Clock size={12} />
                  {it.createdAt?.toDate?.().toLocaleString() || "Just now"}
                  {it.mechanicName && ` · Accepted by ${it.mechanicName}`}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </DashboardLayout>
  );
}

export default EmergencyHistory;
