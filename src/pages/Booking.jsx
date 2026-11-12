
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Calendar,
  Car,
  Wrench,
  ChevronRight,
  Clock,
  ClipboardList,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { collection, query, where, getDocs } from "firebase/firestore";
import DashboardLayout from "../components/DashboardLayout";
import { db, auth } from "../firebase/config";
import "./Services.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

function statusClass(status) {
  return status ? status.toLowerCase().replace(/\s+/g, "-") : "pending";
}

function Booking() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchBookings() {
      try {
        const currentUser = auth.currentUser;
        const ownerId = currentUser ? currentUser.uid : "anonymous";

        const q = query(
          collection(db, "bookings"),
          where("ownerId", "==", ownerId)
        );

        const snapshot = await getDocs(q);

        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        data.sort(
          (a, b) =>
            (b.createdAt?.seconds || 0) -
            (a.createdAt?.seconds || 0)
        );

        setBookings(data);
      } catch (err) {
        console.error("Error fetching bookings:", err);
        setError("Failed to load bookings.");
      } finally {
        setLoading(false);
      }
    }

    fetchBookings();
  }, []);

  return (
    <DashboardLayout
      title="My Bookings"
      subtitle="Track your service bookings and their status."
      navItems={ownerNavigation}
    >
      <div className="my-bookings-page">

        {/* Page heading */}
        <div className="my-bookings-heading">
          <div>
            <span className="my-bookings-eyebrow">
              <Sparkles size={14} />
              YOUR ACTIVITY
            </span>

            <h1>My Bookings</h1>

            <p>
              View and manage all your vehicle service appointments.
            </p>
          </div>

          <Link
            to="/services"
            className="my-bookings-find-btn"
          >
            <Wrench size={16} />
            Find Services
            <ArrowUpRight size={15} />
          </Link>
        </div>

        {/* Booking count */}
        {!loading && !error && bookings.length > 0 && (
          <div className="my-bookings-summary">
            <div className="my-bookings-summary-icon">
              <ClipboardList size={21} />
            </div>

            <div>
              <strong>{bookings.length}</strong>
              <span>
                {bookings.length === 1
                  ? "Total Booking"
                  : "Total Bookings"}
              </span>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="my-bookings-state">
            <div className="my-bookings-loader"></div>
            <h3>Loading your bookings</h3>
            <p>Please wait while we retrieve your appointments.</p>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="my-bookings-state">
            <div className="my-bookings-state-icon error-icon">
              <ClipboardList size={30} />
            </div>
            <h3>Unable to load bookings</h3>
            <p>{error}</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && bookings.length === 0 && (
          <div className="my-bookings-state">
            <div className="my-bookings-state-icon">
              <Calendar size={32} />
            </div>

            <h3>No bookings yet</h3>

            <p>
              You haven't booked any vehicle services yet.
              Explore available services and make your first booking.
            </p>

            <Link
              to="/services"
              className="my-bookings-empty-btn"
            >
              <Wrench size={16} />
              Find Services
            </Link>
          </div>
        )}

        {/* Booking list */}
        {!loading && !error && bookings.length > 0 && (
          <div className="my-bookings-list">

            <div className="my-bookings-list-heading">
              <div>
                <h2>Your Appointments</h2>
                <p>Select a booking to view its details.</p>
              </div>

              <span className="my-bookings-total">
                {bookings.length}{" "}
                {bookings.length === 1 ? "booking" : "bookings"}
              </span>
            </div>

            {bookings.map((b) => (
              <div
                key={b.id}
                className="my-booking-card"
                onClick={() => navigate(`/booking/${b.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/booking/${b.id}`);
                  }
                }}
              >
                <div className="my-booking-card-main">

                  <div className="my-booking-service-icon">
                    <Wrench size={23} />
                  </div>

                  <div className="my-booking-information">
                    <div className="my-booking-title-row">
                      <h3>{b.serviceName}</h3>

                      <span
                        className={`status-badge ${statusClass(b.status)}`}
                      >
                        {b.status || "Pending"}
                      </span>
                    </div>

                    <p className="my-booking-provider">
                      Provided by {b.providerName}
                    </p>

                    <div className="my-booking-meta">

                      <span>
                        <Car size={14} />
                        {b.vehicleLabel || b.vehicleId}
                      </span>

                      <span>
                        <Calendar size={14} />
                        {b.bookingDate}
                      </span>

                      <span>
                        <Clock size={14} />
                        {b.bookingTime}
                      </span>

                    </div>
                  </div>

                </div>

                <div className="my-booking-card-arrow">
                  <ChevronRight size={20} />
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}

export default Booking;
