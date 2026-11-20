import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarCheck,
  LifeBuoy,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Wrench,
  CarFront,
  Search,
} from "lucide-react";
import {
  collection,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";

import DashboardLayout from "../components/DashboardLayout";
import { db } from "../firebase/config";
import useCurrentUser from "../hooks/useCurrentUser";
import "./OwnerHistory.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

const STATUS_ICON = {
  Pending: Clock,
  Confirmed: CalendarCheck,
  Completed: CheckCircle,
  Cancelled: XCircle,
  pending: Clock,
  accepted: CheckCircle,
  tracking: MapPin,
  completed: CheckCircle,
  cancelled: XCircle,
};

function OwnerHistory() {
  const user = useCurrentUser();
  const navigate = useNavigate();

  const [tab, setTab] = useState("bookings");
  const [bookings, setBookings] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (user === undefined) return;
    if (user === null) {
      setBookings([]);
      setEmergencies([]);
      setLoading(false);
      return;
    }

    const unsubB = onSnapshot(
      query(collection(db, "bookings"), where("ownerId", "==", user.uid)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) -
              (a.createdAt?.toMillis?.() ?? 0)
          );
        setBookings(list);
        setLoading(false);
      },
      (err) => {
        console.error("Bookings query error:", err);
        setLoading(false);
      }
    );

    const unsubE = onSnapshot(
      query(
        collection(db, "emergencyRequests"),
        where("ownerId", "==", user.uid)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) -
              (a.createdAt?.toMillis?.() ?? 0)
          );
        setEmergencies(list);
        setLoading(false);
      },
      (err) => {
        console.error("Emergency query error:", err);
        setLoading(false);
      }
    );

    return () => {
      unsubB();
      unsubE();
    };
  }, [user]);

  const term = search.trim().toLowerCase();

  const filteredBookings = bookings.filter((b) => {
    if (!term) return true;
    return (
      b.serviceName?.toLowerCase().includes(term) ||
      b.providerName?.toLowerCase().includes(term) ||
      b.vehicleLabel?.toLowerCase().includes(term) ||
      b.status?.toLowerCase().includes(term)
    );
  });

  const filteredEmergencies = emergencies.filter((e) => {
    if (!term) return true;
    return (
      e.problem?.toLowerCase().includes(term) ||
      e.location?.toLowerCase().includes(term) ||
      e.status?.toLowerCase().includes(term)
    );
  });

  return (
    <DashboardLayout
      title="History"
      subtitle="All your bookings and emergency requests in one place."
      navItems={ownerNavigation}
    >
      <button
        className="history-back"
        onClick={() => navigate("/owner-dashboard")}
      >
        <ArrowLeft size={15} /> Back to Dashboard
      </button>

      <div className="history-tabs">
        <button
          className={tab === "bookings" ? "history-tab active" : "history-tab"}
          onClick={() => setTab("bookings")}
        >
          <CalendarCheck size={16} />
          Bookings
          <span className="history-tab-count">{bookings.length}</span>
        </button>

        <button
          className={
            tab === "emergency" ? "history-tab active" : "history-tab"
          }
          onClick={() => setTab("emergency")}
        >
          <LifeBuoy size={16} />
          Emergency Help
          <span className="history-tab-count">{emergencies.length}</span>
        </button>
      </div>

      <div className="history-search">
        <Search size={16} />
        <input
          type="text"
          placeholder={
            tab === "bookings"
              ? "Search bookings by service, provider, vehicle..."
              : "Search by problem, location, or status..."
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && <p className="ac-muted">Loading history...</p>}

      {tab === "bookings" && (
        <>
          {!loading && filteredBookings.length === 0 && (
            <div className="ac-card history-empty">
              <CalendarCheck size={36} />
              <h3>No bookings found</h3>
              <p>Your service bookings will appear here once you book one.</p>
              <Link to="/services" className="ac-btn ac-btn-primary">
                Find Services
              </Link>
            </div>
          )}

          <div className="history-list">
            {filteredBookings.map((b) => {
              const Icon = STATUS_ICON[b.status] || Clock;
              return (
                <button
                  key={b.id}
                  className="history-card"
                  onClick={() => navigate(`/booking/${b.id}`)}
                >
                  <div className="history-card-icon">
                    <Wrench size={20} />
                  </div>

                  <div className="history-card-body">
                    <div className="history-card-title-row">
                      <h3>{b.serviceName || "Service Booking"}</h3>
                      <span
                        className={`history-status ${(
                          b.status || "Pending"
                        ).toLowerCase()}`}
                      >
                        <Icon size={12} /> {b.status || "Pending"}
                      </span>
                    </div>

                    <p className="history-card-sub">
                      {b.providerName || "Provider"}
                    </p>

                    <div className="history-card-meta">
                      <span>
                        <CarFront size={13} /> {b.vehicleLabel || "Vehicle"}
                      </span>
                      <span>
                        <CalendarCheck size={13} /> {b.bookingDate || "—"}
                      </span>
                      {b.bookingTime && (
                        <span>
                          <Clock size={13} /> {b.bookingTime}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {tab === "emergency" && (
        <>
          {!loading && filteredEmergencies.length === 0 && (
            <div className="ac-card history-empty">
              <LifeBuoy size={36} />
              <h3>No emergency requests found</h3>
              <p>Your roadside assistance requests will appear here.</p>
              <Link to="/emergency" className="ac-btn ac-btn-emergency">
                Request Emergency Help
              </Link>
            </div>
          )}

          <div className="history-list">
            {filteredEmergencies.map((e) => {
              const Icon = STATUS_ICON[e.status] || Clock;
              return (
                <button
                  key={e.id}
                  className="history-card"
                  onClick={() => navigate(`/emergency/${e.id}`)}
                >
                  <div className="history-card-icon emergency">
                    <AlertTriangle size={20} />
                  </div>

                  <div className="history-card-body">
                    <div className="history-card-title-row">
                      <h3>{e.problem || "Emergency Request"}</h3>
                      <span
                        className={`history-status ${(
                          e.status || "pending"
                        ).toLowerCase()}`}
                      >
                        <Icon size={12} /> {e.status || "pending"}
                      </span>
                    </div>

                    <p className="history-card-sub">
                      <MapPin size={13} /> {e.location || "Unknown location"}
                    </p>

                    <div className="history-card-meta">
                      <span>
                        <Clock size={13} />{" "}
                        {e.createdAt?.toDate?.().toLocaleString() || "—"}
                      </span>
                      {e.mechanicName && (
                        <span>
                          <CheckCircle size={13} /> {e.mechanicName}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

export default OwnerHistory;