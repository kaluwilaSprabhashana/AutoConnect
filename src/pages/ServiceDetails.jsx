import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Tag,
  CheckCircle,
  ChevronDown,
  Car,
  Phone,
  CalendarDays,
  Wrench,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  doc,
  getDoc,
  addDoc,
  collection,
  serverTimestamp,
  query,
  where,
  getDocs,
} from "firebase/firestore";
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

// NEW: phone validator — accepts 0771234567, +94771234567, 077-123-4567, +94 77 123 4567
function validatePhone(value) {
  const trimmed = value.trim();
  if (!trimmed) return "Contact number is required.";
  const digits = trimmed.replace(/[\s\-().+]/g, "");
  if (!/^\d+$/.test(digits)) {
    return "Phone number can only contain digits, spaces, +, -, ( ).";
  }
  if (digits.length < 7 || digits.length > 15) {
    return "Phone number must be 7–15 digits.";
  }
  return "";
}

function ServiceDetails() {
  // 1. Read BOTH IDs from the URL
  const { stationId, serviceId } = useParams();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [userVehicles, setUserVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);

  const [form, setForm] = useState({
    vehicleId: "",
    contactNumber: "",
    bookingDate: "",
    bookingTime: "",
    description: "",
  });

  // NEW: per-field errors
  const [fieldErrors, setFieldErrors] = useState({});

  // 1. Fetch the Station and Service details
  useEffect(() => {
    async function fetchService() {
      try {
        const stationRef = doc(db, "serviceStations", stationId);
        const stationSnap = await getDoc(stationRef);

        if (stationSnap.exists()) {
          const stationData = stationSnap.data();

          const foundService = (stationData.services || []).find(
            (s) => s.id === serviceId
          );

          if (foundService) {
            setService({
              ...foundService,
              id: serviceId,
              providerName: stationData.companyName,
              location: stationData.address,
              isVerified: stationData.verificationStatus === "verified",
            });
          } else {
            setError("Service not found.");
          }
        } else {
          setError("Station not found.");
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load service");
      } finally {
        setLoading(false);
      }
    }

    if (stationId && serviceId) {
      fetchService();
    }
  }, [stationId, serviceId]);

  // 2. Fetch the User's Vehicles
  useEffect(() => {
    async function fetchVehicles() {
      try {
        const currentUser = auth.currentUser;
        const ownerId = currentUser ? currentUser.uid : "anonymous";

        const q = query(
          collection(db, "vehicles"),
          where("ownerId", "==", ownerId)
        );

        const snapshot = await getDocs(q);

        const vehiclesData = snapshot.docs.map((doc) => {
          const data = doc.data();

          return {
            id: doc.id,
            label: `${data.manufacturer || "Unknown"} ${
              data.model || ""
            } · ${data.registrationNumber || ""}`,
          };
        });

        setUserVehicles(vehiclesData);
      } catch (err) {
        console.error("Error fetching vehicles:", err);
      } finally {
        setLoadingVehicles(false);
      }
    }

    fetchVehicles();
  }, []);

  const today = new Date().toISOString().split("T")[0];

  // NEW: live validation — recomputed on every change
  const liveErrors = useMemo(() => {
    const errs = {};

    if (!form.vehicleId) {
      errs.vehicleId = "Please select a vehicle.";
    }

    const phoneErr = validatePhone(form.contactNumber);
    if (phoneErr) errs.contactNumber = phoneErr;

    if (!form.bookingDate) {
      errs.bookingDate = "Please choose a preferred date.";
    } else if (form.bookingDate < today) {
      errs.bookingDate = "Date cannot be in the past.";
    }

    if (!form.bookingTime) {
      errs.bookingTime = "Please choose a preferred time.";
    }

    return errs;
  }, [form, today]);

  const isFormValid = Object.keys(liveErrors).length === 0;

  // NEW: clear error for a field when its value changes
  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleBlur = (key) => () => {
    setFieldErrors((prev) => ({ ...prev, [key]: liveErrors[key] || "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // NEW: block submit if anything is invalid
    const found = liveErrors;
    if (Object.keys(found).length > 0) {
      setFieldErrors(found);
      // scroll first invalid field into view
      const firstKey = Object.keys(found)[0];
      const el = document.querySelector(`[data-field="${firstKey}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSubmitting(true);

    try {
      const currentUser = auth.currentUser;
      const ownerId = currentUser ? currentUser.uid : "anonymous";
      const selectedVehicle = userVehicles.find(
        (v) => v.id === form.vehicleId
      );

      await addDoc(collection(db, "bookings"), {
        ownerId,
        stationId,
        vehicleId: form.vehicleId,
        vehicleLabel: selectedVehicle
          ? selectedVehicle.label
          : "Unknown Vehicle",
        contactNumber: form.contactNumber.trim(),
        serviceId: service.id,
        serviceName: service.title,
        providerName: service.providerName,
        requestedDate: form.bookingDate,
        requestedTime: form.bookingTime,
        description: form.description,
        status: "Pending",
        createdAt: serverTimestamp(),
      });

      setSubmitted(true);
      setTimeout(() => navigate("/booking"), 1500);
    } catch (err) {
      console.error("Booking error:", err);
      setError("Failed to submit booking. Please try again.");
      setSubmitting(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <DashboardLayout title="Loading..." navItems={ownerNavigation}>
        <div className="service-details-state">
          <div className="service-details-loader"></div>
          <h3>Loading service details</h3>
          <p>Please wait while we fetch the service information.</p>
        </div>
      </DashboardLayout>
    );
  }

  // Service not found state
  if (error && !service) {
    return (
      <DashboardLayout title="Service Not Found" navItems={ownerNavigation}>
        <div className="service-details-state">
          <div className="service-state-icon">
            <Wrench size={30} />
          </div>
          <h3>{error}</h3>
          <p>The requested service could not be loaded.</p>
          <Link to="/services" className="ac-btn ac-btn-primary">
            Back to Services
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  // Booking success state
  if (submitted) {
    return (
      <DashboardLayout title="Booking Submitted" navItems={ownerNavigation}>
        <div className="service-details-state success-state">
          <div className="booking-success-icon">
            <CheckCircle size={42} />
          </div>
          <h2>Booking request sent!</h2>
          <p>
            Your booking request has been submitted successfully. The station
            will assign a time slot.
          </p>
          <span className="success-redirect-text">
            Redirecting to your bookings...
          </span>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={service.title}
      subtitle={`Provided by ${service.providerName}`}
      navItems={ownerNavigation}
    >
      <div className="service-details-page">
        {/* Back navigation */}
        <button
          className="service-details-back"
          onClick={() => navigate("/services")}
        >
          <ArrowLeft size={17} />
          <span>Back to services</span>
        </button>

        {/* Page heading */}
        <div className="service-details-heading">
          <div>
            <span className="service-details-eyebrow">
              <Sparkles size={14} />
              SERVICE INFORMATION
            </span>
            <h1>Service Details</h1>
            <p>Review the service information and book an appointment.</p>
          </div>

          <div className="service-details-trust">
            <ShieldCheck size={17} />
            <span>Easy online booking</span>
          </div>
        </div>

        <div className="service-detail-layout">
          {/* LEFT SIDE: Service Information */}
          <div className="service-detail-left">
            <div className="service-detail-card ac-card">
              <div className="service-detail-top">
                <div className="service-detail-main-icon">
                  <Wrench size={30} />
                </div>

                <span className="service-category-badge">
                  <Tag size={13} />
                  {service.category}
                </span>
              </div>

              <div className="service-detail-title">
                <span className="service-detail-small-label">
                  AVAILABLE SERVICE
                </span>

                <h2>{service.title}</h2>

                <p className="service-detail-description">
                  {service.description}
                </p>
              </div>

              <div className="service-detail-divider"></div>

              <div className="service-detail-info-grid">
                <div className="service-info-item">
                  <div className="service-info-icon">
                    <Wrench size={17} />
                  </div>
                  <div>
                    <span>Service Provider</span>
                    <strong>{service.providerName}</strong>
                    <span
                      style={{
                        display: "inline-block",
                        width: "fit-content",
                        marginTop: 4,
                        padding: "2px 8px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 700,
                        background: service.isVerified
                          ? "rgba(66, 201, 138, 0.14)"
                          : "rgba(232, 182, 90, 0.14)",
                        color: service.isVerified ? "#42C98A" : "#E8B65A",
                      }}
                    >
                      {service.isVerified
                        ? "✓ Verified Station"
                        : "Not Verified"}
                    </span>
                  </div>
                </div>

                <div className="service-info-item">
                  <div className="service-info-icon">
                    <MapPin size={17} />
                  </div>
                  <div>
                    <span>Service Location</span>
                    <strong>{service.location}</strong>
                  </div>
                </div>

                <div className="service-info-item">
                  <div className="service-info-icon">
                    <Clock size={17} />
                  </div>
                  <div>
                    <span>Estimated Duration</span>
                    <strong>{service.duration}</strong>
                  </div>
                </div>

                <div className="service-info-item">
                  <div className="service-info-icon">
                    <Tag size={17} />
                  </div>
                  <div>
                    <span>Service Category</span>
                    <strong>{service.category}</strong>
                  </div>
                </div>
              </div>

              <div className="service-detail-price-panel">
                <div>
                  <span>Service Price</span>
                  <p>Estimated service cost</p>
                </div>

                <strong>
                  Rs. {Number(service.price)?.toLocaleString()}
                </strong>
              </div>
            </div>

            {/* Information panel */}
            <div className="service-detail-note">
              <div className="service-note-icon">
                <ShieldCheck size={20} />
              </div>
              <div>
                <strong>Before you book</strong>
                <p>
                  Select your vehicle and provide your preferred date and
                  time. The service provider will receive your booking request
                  and confirm your slot.
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT SIDE: Booking Form */}
          <form
            className="service-booking-card ac-card"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="booking-form-heading">
              <div className="booking-form-icon">
                <CalendarDays size={22} />
              </div>

              <div>
                <span>APPOINTMENT</span>
                <h2>Book This Service</h2>
                <p>Complete the details below to continue.</p>
              </div>
            </div>

            {error && <div className="booking-form-error">{error}</div>}

            {/* Vehicle selection */}
            <label className="booking-field" data-field="vehicleId">
              <span className="booking-field-label">
                <Car size={15} />
                Select Vehicle
                <span className="required-mark">*</span>
              </span>

              <div className="booking-select-wrapper">
                <select
                  value={form.vehicleId}
                  onChange={(e) => setField("vehicleId", e.target.value)}
                  onBlur={handleBlur("vehicleId")}
                  disabled={loadingVehicles || userVehicles.length === 0}
                  aria-invalid={!!fieldErrors.vehicleId}
                >
                  <option value="" disabled>
                    {loadingVehicles
                      ? "Loading your vehicles..."
                      : "Choose a vehicle"}
                  </option>

                  {userVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>

                <ChevronDown size={17} />
              </div>

              {fieldErrors.vehicleId && (
                <span className="booking-field-note vehicle-warning">
                  {fieldErrors.vehicleId}
                </span>
              )}

              {!loadingVehicles && userVehicles.length === 0 && (
                <span className="booking-field-note vehicle-warning">
                  No vehicles found. <Link to="/add-vehicle">Add a vehicle</Link>{" "}
                  to continue.
                </span>
              )}
            </label>

            {/* Contact number */}
            <label className="booking-field" data-field="contactNumber">
              <span className="booking-field-label">
                <Phone size={15} />
                Contact Number
                <span className="required-mark">*</span>
              </span>

              <input
                type="tel"
                placeholder="e.g. 077 123 4567"
                value={form.contactNumber}
                onChange={(e) => setField("contactNumber", e.target.value)}
                onBlur={handleBlur("contactNumber")}
                maxLength={20}
                aria-invalid={!!fieldErrors.contactNumber}
              />

              {fieldErrors.contactNumber && (
                <span className="booking-field-note vehicle-warning">
                  {fieldErrors.contactNumber}
                </span>
              )}
            </label>

            {/* Date and time */}
            <div className="booking-date-time-grid">
              <label className="booking-field" data-field="bookingDate">
                <span className="booking-field-label">
                  <CalendarDays size={15} />
                  Preferred Date
                  <span className="required-mark">*</span>
                </span>

                <input
                  type="date"
                  min={today}
                  value={form.bookingDate}
                  onChange={(e) => setField("bookingDate", e.target.value)}
                  onBlur={handleBlur("bookingDate")}
                  aria-invalid={!!fieldErrors.bookingDate}
                />

                {fieldErrors.bookingDate && (
                  <span className="booking-field-note vehicle-warning">
                    {fieldErrors.bookingDate}
                  </span>
                )}
              </label>

              <label className="booking-field" data-field="bookingTime">
                <span className="booking-field-label">
                  <Clock size={15} />
                  Preferred Time
                  <span className="required-mark">*</span>
                </span>

                <input
                  type="time"
                  value={form.bookingTime}
                  onChange={(e) => setField("bookingTime", e.target.value)}
                  onBlur={handleBlur("bookingTime")}
                  aria-invalid={!!fieldErrors.bookingTime}
                />

                {fieldErrors.bookingTime && (
                  <span className="booking-field-note vehicle-warning">
                    {fieldErrors.bookingTime}
                  </span>
                )}
              </label>
            </div>

            <div className="booking-estimated-time">
              <Clock size={14} />
              Estimated service time: {service.duration}
            </div>

            {/* Additional description */}
            <label className="booking-field">
              <span className="booking-field-label">
                Additional Description
                <span className="optional-mark">Optional</span>
              </span>

              <textarea
                rows={4}
                value={form.description}
                onChange={(e) => setField("description", e.target.value)}
                placeholder="Describe any specific issue or request..."
                maxLength={500}
              />
            </label>

            {/* Submit button */}
            <button
              type="submit"
              className="service-confirm-booking"
              disabled={submitting || userVehicles.length === 0 || !isFormValid}
            >
              {submitting ? (
                <>
                  <span className="booking-button-spinner"></span>
                  Submitting...
                </>
              ) : (
                <>
                  Confirm Booking
                  <ArrowLeft size={17} className="booking-button-arrow" />
                </>
              )}
            </button>

            <p className="booking-form-footer">
              <ShieldCheck size={14} />
              Your booking request will be sent to the service provider.
            </p>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default ServiceDetails;