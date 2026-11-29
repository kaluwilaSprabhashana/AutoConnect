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
  Tag,
  Phone,
  Percent,
  Sparkles,
  Star,
  ChevronRight,
  Gauge,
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
import "./OwnerDashboard.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

const SEARCH_ITEMS = [
  { label: "Overview", path: "/owner-dashboard" },
  { label: "My Vehicles", path: "/vehicles" },
  { label: "Add Vehicle", path: "/add-vehicle" },
  { label: "Find Services", path: "/services" },
  { label: "My Bookings", path: "/booking" },
  { label: "Emergency Help", path: "/emergency" },
  { label: "Emergency History", path: "/owner-history" },
];

const OFFERS = [
  {
    id: "o1",
    title: "20% Off Full Vehicle Service",
    station: "AutoCare Pro — Colombo 05",
    code: "AUTOCARE20",
    validTill: "30 Feb 2027",
    accent: "#42C98A",
  },
  {
    id: "o2",
    title: "Free Oil Change on 3rd Visit",
    station: "SpeedFix Motors — Nugegoda",
    code: "SPEEDFIX3",
    validTill: "15 Feb 2027",
    accent: "#6F9FD8",
  },
  {
    id: "o3",
    title: "15% Off Brake Service",
    station: "MotorLab — Kandy",
    code: "MOTORLAB15",
    validTill: "10 Feb 2027",
    accent: "#E8753E",
  },
  {
    id: "o4",
    title: "Free AC Inspection",
    station: "CoolDrive Auto — Galle",
    code: "COOLDRIVE",
    validTill: "25 Feb 2027",
    accent: "#B9D7FF",
  },
];

const STATIONS = [
  {
    id: "s1",
    name: "AutoCare Pro",
    location: "Colombo 05",
    rating: 4.8,
    phone: "+94 77 123 4567",
    open: "Open · 8am – 7pm",
  },
  {
    id: "s2",
    name: "SpeedFix Motors",
    location: "Nugegoda",
    rating: 4.6,
    phone: "+94 71 987 6543",
    open: "Open · 9am – 8pm",
  },
  {
    id: "s3",
    name: "MotorLab",
    location: "Kandy",
    rating: 4.7,
    phone: "+94 81 456 7890",
    open: "Open · 8am – 6pm",
  },
  {
    id: "s4",
    name: "CoolDrive Auto",
    location: "Galle",
    rating: 4.5,
    phone: "+94 91 222 3344",
    open: "Open · 9am – 7pm",
  },
  {
    id: "s5",
    name: "PowerGear Garage",
    location: "Negombo",
    rating: 4.4,
    phone: "+94 76 555 7788",
    open: "Open · 8am – 9pm",
  },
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
    if (user === undefined) return;
    if (user === null) {
      setVehicles([]);
      setBookings([]);
      setEmergencies([]);
      return;
    }

    const unsubV = onSnapshot(
      query(collection(db, "vehicles"), where("ownerId", "==", user.uid)),
      (snap) => {
        setVehicles(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.error("Vehicles query error:", err)
    );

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
      },
      (err) => console.error("Bookings query error:", err)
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
      },
      (err) => console.error("Emergency query error:", err)
    );

    return () => {
      unsubV();
      unsubB();
      unsubE();
    };
  }, [user]);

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
    (b) => (b.status || "").toLowerCase() === "completed"
  ).length;
  const activeCount = bookings.filter((b) => {
    const s = (b.status || "").toLowerCase();
    return s === "pending" || s === "confirmed" || s === "active";
  }).length;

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
      onViewAllNotifications={() => navigate("/owner-history")}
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
            <button
              type="button"
              onClick={() => navigate("/owner-history")}
              className="ac-btn ac-btn-outline"
              style={{ cursor: "pointer" }}
            >
              History
            </button>
          </div>
        </section>
      </div>

      <section className="owner-offers-section">
        <div className="owner-offers-heading">
          <div>
            <span className="owner-offers-eyebrow">
              <Sparkles size={13} /> EXCLUSIVE FOR YOU
            </span>
            <h2>Offers & Promotions</h2>
            <p className="ac-muted">
              Save on your next service with these partner deals.
            </p>
          </div>
          <a href="/services" className="owner-text-link">
            View All <ArrowUpRight size={15} />
          </a>
        </div>

        <div className="owner-offers-scroller" role="list">
          {OFFERS.map((offer) => (
            <article
              key={offer.id}
              className="owner-offer-card"
              role="listitem"
              style={{ "--offer-accent": offer.accent }}
            >
              <div className="offer-glow" aria-hidden="true" />
              <div className="offer-top">
                <span className="offer-tag">
                  <Percent size={12} /> OFFER
                </span>
                <span className="offer-code">{offer.code}</span>
              </div>
              <h3>{offer.title}</h3>
              <p className="offer-station">
                <MapPin size={13} /> {offer.station}
              </p>
              <div className="offer-footer">
                <span className="offer-valid">
                  <Tag size={12} /> Valid till {offer.validTill}
                </span>
                <a href="/services" className="offer-cta">
                  Book <ChevronRight size={14} />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="owner-stations-section">
        <div className="owner-offers-heading">
          <div>
            <span className="owner-offers-eyebrow">
              <Gauge size={13} /> TRUSTED PARTNERS
            </span>
            <h2>Nearby Service Stations</h2>
            <p className="ac-muted">
              Highly rated stations you can call directly.
            </p>
          </div>
          <a href="/services" className="owner-text-link">
            Explore <ArrowUpRight size={15} />
          </a>
        </div>

        <div className="owner-stations-scroller" role="list">
          {STATIONS.map((s) => (
            <article key={s.id} className="owner-station-card" role="listitem">
              <div className="station-header">
                <div className="station-icon">
                  <Wrench size={18} />
                </div>
                <div className="station-title">
                  <h3>{s.name}</h3>
                  <span>
                    <MapPin size={12} /> {s.location}
                  </span>
                </div>
                <span className="station-rating">
                  <Star size={12} /> {s.rating}
                </span>
              </div>

              <p className="station-open">
                <span className="station-open-dot" /> {s.open}
              </p>

              <div className="station-actions">
                <a href={`tel:${s.phone}`} className="station-call">
                  <Phone size={13} /> {s.phone}
                </a>
                <a
                  href="/services"
                  className="station-book"
                  aria-label={`Book ${s.name}`}
                >
                  Book
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </DashboardLayout>
  );
}

export default OwnerDashboard;
