
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Car,
  Calendar,
  MapPin,
  Wrench,
  Clock,
  ClipboardList,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
  XCircle,
  Sparkles,
} from "lucide-react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import DashboardLayout from "../components/DashboardLayout";
import { db } from "../firebase/config";
import "./Services.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

function statusClass(status) {
  return status
    ? status.toLowerCase().replace(/\s+/g, "-")
    : "pending";
}

function BookingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    async function fetchBooking() {
      try {
        const ref = doc(db, "bookings", id);
        const snap = await getDoc(ref);

        if (snap.exists()) {
          setBooking({ id: snap.id, ...snap.data() });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchBooking();
  }, [id]);

  const handleCancel = async () => {
    if (!booking || booking.status !== "Pending") return;

    setCancelling(true);

    try {
      await updateDoc(
        doc(db, "bookings", booking.id),
        { status: "Cancelled" }
      );

      setBooking({ ...booking, status: "Cancelled" });
    } catch (err) {
      console.error(err);
      alert("Failed to cancel.");
    } finally {
      setCancelling(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <DashboardLayout
        title="Loading..."
        navItems={ownerNavigation}
      >
        <div className="booking-details-state">
          <div className="my-bookings-loader"></div>
          <h3>Loading booking details</h3>
          <p>Please wait while we retrieve your booking.</p>
        </div>
      </DashboardLayout>
    );
  }

  // Booking not found
  if (!booking) {
    return (
      <DashboardLayout
        title="Booking Not Found"
        navItems={ownerNavigation}
      >
        <div className="booking-details-state">
          <div className="booking-details-state-icon">
            <AlertCircle size={30} />
          </div>

          <h3>Booking not found</h3>

          <p>
            We couldn't find the booking you're looking for.
          </p>

          <button
            className="booking-details-back-btn"
            onClick={() => navigate("/booking")}
          >
            <ArrowLeft size={16} />
            Back to Bookings
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const canCancel = booking.status === "Pending";

  return (
    <DashboardLayout
      title="Booking Details"
      subtitle={`Booking ID: ${booking.id}`}
      navItems={ownerNavigation}
    >
      <div className="booking-details-page">

        {/* Back navigation */}
        <button
          className="booking-details-back"
          onClick={() => navigate("/booking")}
        >
          <ArrowLeft size={17} />
          Back to bookings
        </button>

        {/* Page heading */}
        <div className="booking-details-heading">
          <div>
            <span className="booking-details-eyebrow">
              <Sparkles size={14} />
              APPOINTMENT INFORMATION
            </span>

            <h1>Booking Details</h1>

            <p>
              Review your appointment information and booking status.
            </p>
          </div>
        </div>

        <div className="booking-details-layout">

          {/* Main booking information */}
          <div className="booking-details-main">

            <div className="booking-details-card">

              {/* Service heading and status */}
              <div className="booking-details-service-header">

                <div className="booking-details-service-icon">
                  <Wrench size={26} />
                </div>

                <div className="booking-details-service-title">
                  <span>SERVICE BOOKING</span>
                  <h2>{booking.serviceName}</h2>
                  <p>Provided by {booking.providerName}</p>
                </div>

                <span
                  className={`status-badge ${statusClass(booking.status)}`}
                >
                  {booking.status || "Pending"}
                </span>

              </div>

              <div className="booking-details-divider"></div>

              {/* Appointment details */}
              <div className="booking-details-section-title">
                <ClipboardList size={17} />
                <h3>Appointment Information</h3>
              </div>

              <div className="booking-details-info-grid">

                <div className="booking-details-info-item">
                  <div className="booking-details-info-icon">
                    <Car size={18} />
                  </div>

                  <div>
                    <span>Selected Vehicle</span>
                    <strong>
                      {booking.vehicleLabel || booking.vehicleId}
                    </strong>
                  </div>
                </div>

                <div className="booking-details-info-item">
                  <div className="booking-details-info-icon">
                    <Calendar size={18} />
                  </div>

                  <div>
                    <span>Booking Date</span>
                    <strong>{booking.bookingDate}</strong>
                  </div>
                </div>

                <div className="booking-details-info-item">
                  <div className="booking-details-info-icon">
                    <Clock size={18} />
                  </div>

                  <div>
                    <span>Preferred Time</span>
                    <strong>{booking.bookingTime}</strong>
                  </div>
                </div>

                <div className="booking-details-info-item">
                  <div className="booking-details-info-icon">
                    <MapPin size={18} />
                  </div>

                  <div>
                    <span>Service Provider</span>
                    <strong>{booking.providerName}</strong>
                  </div>
                </div>

              </div>

              {/* Description */}
              <div className="booking-details-description">
                <div className="booking-details-section-title">
                  <Wrench size={17} />
                  <h3>Additional Description</h3>
                </div>

                <p>
                  {booking.description || "No additional description provided."}
                </p>
              </div>

            </div>

          </div>

          {/* Right side status and actions */}
          <aside className="booking-details-sidebar">

            <div className="booking-status-card">

              <div className="booking-status-card-icon">
                {booking.status === "Cancelled" ? (
                  <XCircle size={25} />
                ) : booking.status === "Completed" ? (
                  <CheckCircle size={25} />
                ) : (
                  <Clock size={25} />
                )}
              </div>

              <span className="booking-status-label">
                CURRENT STATUS
              </span>

              <h3>{booking.status || "Pending"}</h3>

              <p>
                {booking.status === "Cancelled"
                  ? "This booking has been cancelled."
                  : booking.status === "Completed"
                  ? "This service booking has been completed."
                  : booking.status === "Confirmed"
                  ? "Your service appointment has been confirmed."
                  : "Your booking request is waiting for the service provider."}
              </p>

              <div
                className={`booking-status-indicator ${statusClass(
                  booking.status
                )}`}
              >
                <span></span>
                {booking.status || "Pending"}
              </div>

            </div>

            {/* Cancellation section */}
            {canCancel && (
              <div className="booking-cancel-card">
                <div className="booking-cancel-heading">
                  <AlertCircle size={18} />
                  <strong>Need to cancel?</strong>
                </div>

                <p>
                  You can cancel this booking while its status is Pending.
                </p>

                <button
                  className="booking-cancel-btn"
                  onClick={handleCancel}
                  disabled={cancelling}
                >
                  {cancelling ? (
                    <>
                      <span className="booking-cancel-spinner"></span>
                      Cancelling...
                    </>
                  ) : (
                    <>
                      <XCircle size={16} />
                      Cancel Booking
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Booking support note */}
            <div className="booking-details-help">
              <ShieldCheck size={19} />

              <div>
                <strong>Booking information</strong>
                <p>
                  Keep your booking details available when contacting
                  your service provider.
                </p>
              </div>
            </div>

          </aside>

        </div>
      </div>
    </DashboardLayout>
  );
}

export default BookingDetails;
