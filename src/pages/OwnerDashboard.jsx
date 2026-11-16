import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CarFront,
  CalendarCheck,
  Wrench,
  ClipboardCheck,
  Plus,
  ArrowUpRight,
  LifeBuoy,
  CheckCircle,
  MapPin,
  Clock,
} from "lucide-react";
import {
  collection,
  query,
  where,
  onSnapshot,
  orderBy,
  limit,
} from "firebase/firestore";

import DashboardLayout from "../components/DashboardLayout";
import { db } from "../firebase/config";
import useCurrentUser from "../hooks/useCurrentUser";
import "./OwnerDashboard.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

// Items shown in the search popover
const SEARCH_ITEMS = [
  { label: "Overview", path: "/owner-dashboard" },
  { label: "My Vehicles", path: "/vehicles" },
  { label: "Add Vehicle", path: "/add-vehicle" },
  { label: "Find Services", path: "/services" },
  { label: "My Bookings", path: "/booking" },
  { label: "Emergency Help", path: "/emergency" },
  { label: "Emergency History", path: "/emergency-history" },
];

function OwnerDashboard() {
  const user = useCurrentUser();
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [emergencies, setEmergencies] = useState([]);

  const [seenIds, setSeenIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("seenEmergencyIds") || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!user) return;

    const unsubV = onSnapshot(
      query(
        collection(db, "vehicles"),
        where("ownerId", "==", user.uid)
      ),
      (snap) => {
        setVehicles(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    const unsubB = onSnapshot(
      query(
        collection(db, "bookings"),
        where("ownerId", "==", user.uid),
        orderBy("createdAt", "desc"),
        limit(50)
      ),
      (snap) => {
        setBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    const unsubE = onSnapshot(
      query(
        collection(db, "emergencyRequests"),
        where("ownerId", "==", user.uid),
        orderBy("createdAt", "desc"),
        limit(20)
      ),
      (snap) => {
        setEmergencies(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    return () => {
      unsubV();
      unsubB();
      unsubE();
    };
  }, [user]);

  // Notifications = recent emergencies, marked "seen" when bell opens
  const notifications = useMemo(() => emergencies.slice(0, 8), [emergencies]);
  const unreadNotifications = notifications.filter(
    (n) => !seenIds.includes(n.id)
  );

  const handleBellOpen = () => {
    const ids = notifications.map((n) => n.id);
    const merged = Array.from(new Set([...seenIds, ...ids]));
    setSeenIds(merged);
    localStorage.setItem("seenEmergencyIds", JSON.stringify(merged));
  };

  const completedCount = bookings.filter(
    (b) => b.status === "Completed"
  ).length;
  const activeCount = bookings.filter(
    (b) => b.status === "Pending" || b.status === "Confirmed"
  ).length;

  const stats = [
    { label: "Registered Vehicles", value: vehicles.length, icon: CarFront },
    { label: "Total Bookings", value: bookings.length, icon: CalendarCheck },
    { label: "Active Services", value: activeCount, icon: Wrench },
    { label: "Completed Services", value: completedCount, icon: ClipboardCheck },
  ];

  const latestEmergency = emergencies[0];

  return (
    <DashboardLayout
      title="Welcome Back"
      subtitle="Manage your vehicles, bookings and automotive services."
      navItems={ownerNavigation}
      searchItems={SEARCH_ITEMS}
      notifications={unreadNotifications}
      onNotificationsOpen={handleBellOpen}
      onViewAllNotifications={() => navigate("/emergency-history")}
    >
      <div className="owner-stats">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <div className="owner-stat-card" key={item.label}>
              <div className="owner-stat-top">
                <span>{item.label}</span>
                <Icon size={20} />
              </div>
              <h2>{item.value}</h2>
              <span className="owner-stat-note">Your account overview</span>
            </div>
          );
        })}
      </div>

      <div className="owner-grid">
        <section className="ac-card">
          <div className="owner-section-heading">
            <div>
              <h2>My Vehicles</h2>
              <p className="ac-muted">Your registered vehicles</p>
            </div>
            <a href="/vehicles" className="owner-text-link">
              View All <ArrowUpRight size={15} />
            </a>
          </div>

          {vehicles.length === 0 ? (
            <div className="vehicle-empty">
              <CarFront size={35} />
              <h3>No vehicle details displayed yet</h3>
              <p>Add a vehicle to manage its services and maintenance.</p>
              <a href="/add-vehicle" className="ac-btn ac-btn-primary">
                <Plus size={17} /> Add Vehicle
              </a>
            </div>
          ) : (
            <div className="owner-vehicle-mini-list">
              {vehicles.slice(0, 3).map((v) => (
                <div className="owner-vehicle-mini" key={v.id}>
                  <div className="owner-vehicle-mini-icon">
                    <CarFront size={18} />
                  </div>
                  <div>
                    <strong>
                      {v.manufacturer} {v.model}
                    </strong>
                    <span>
                      {v.registrationNumber} · {v.fuelType}
                    </span>
                  </div>
                  <a
                    href={`/vehicles/${v.id}`}
                    className="owner-vehicle-mini-link"
                  >
                    View
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="owner-emergency">
          <div className="emergency-icon">
            <LifeBuoy size={26} />
          </div>

          <span className="owner-emergency-label">ROADSIDE ASSISTANCE</span>

          <h2>Vehicle trouble?</h2>
          <p>
            Request assistance from nearby mechanics and service providers
            when you need help.
          </p>

          {latestEmergency && (
            <div className="owner-emergency-latest">
              <span
                className={`owner-emergency-badge ${
                  latestEmergency.status || "pending"
                }`}
              >
                {latestEmergency.status === "accepted" ? (
                  <CheckCircle size={13} />
                ) : latestEmergency.status === "tracking" ? (
                  <MapPin size={13} />
                ) : (
                  <Clock size={13} />
                )}
                {latestEmergency.status || "pending"}
              </span>
              <p className="owner-emergency-latest-text">
                {latestEmergency.problem} · {latestEmergency.location}
              </p>
              <a
                href={`/emergency/${latestEmergency.id}`}
                className="owner-emergency-track-link"
              >
                Track request
              </a>
            </div>
          )}

          <div className="owner-emergency-actions">
            <a href="/emergency" className="ac-btn ac-btn-emergency">
              Request Emergency Help
            </a>
            <a href="/emergency-history" className="ac-btn ac-btn-outline">
              History
            </a>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

export default OwnerDashboard;