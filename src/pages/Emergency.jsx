import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CarFront,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Phone,
  AlertTriangle,
  LifeBuoy,
  Clock,
  ShieldCheck,
  CheckCircle,
  Wrench,
  Navigation
} from "lucide-react";

import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp
} from "firebase/firestore";

import { auth, db } from "../firebase/config";
import "./Emergency.css";

function Emergency() {
  const [problem, setProblem] = useState("");
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [urgency, setUrgency] = useState("high");
  const [description, setDescription] = useState("");
  const [vehicle, setVehicle] = useState("");

  const [coords, setCoords] = useState(null); // { lat, lng }
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [requestId, setRequestId] = useState("");

  // NEW: phone validation error
  const [phoneError, setPhoneError] = useState("");

  // Automatically ask for GPS when the page loads
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocError("Geolocation is not supported by this browser.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });
        setLocation((prev) =>
          prev || `GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
        );
        setLocating(false);
        setLocError("");
      },
      () => {
        setLocError(
          "Location access denied. Please type your location or click Refresh."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  const refreshLocation = () => {
    if (!navigator.geolocation) return;

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng });
        setLocation(`GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        setLocating(false);
        setLocError("");
      },
      () => {
        setLocError("Unable to refresh location. Please allow location access.");
        setLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  // NEW: validates a phone number
  // Accepts: 0771234567, +94771234567, 077-123-4567, +94 77 123 4567
  const validatePhone = (value) => {
    const trimmed = value.trim();
    if (!trimmed) return "Contact number is required.";
    // digits only (after removing spaces, dashes, parens, +)
    const digits = trimmed.replace(/[\s\-().+]/g, "");
    if (!/^\d+$/.test(digits)) {
      return "Phone number can only contain digits, spaces, +, -, ( ).";
    }
    if (digits.length < 7 || digits.length > 15) {
      return "Phone number must be 7–15 digits.";
    }
    return "";
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value;
    setPhone(value);
    // Clear error while typing
    if (phoneError) setPhoneError("");
  };

  const handlePhoneBlur = () => {
    setPhoneError(validatePhone(phone));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    const user = auth.currentUser;

    if (!user) {
      setError("Please log in before submitting an emergency request.");
      return;
    }

    if (!coords) {
      setError("We need your location. Please allow location access or refresh.");
      return;
    }

    // NEW: block submit if phone is invalid
    const phoneErr = validatePhone(phone);
    if (phoneErr) {
      setPhoneError(phoneErr);
      return;
    }

    setLoading(true);

    try {
      // Get the owner's display name for the mechanic to see
      let ownerName = user.email || "Vehicle Owner";
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          ownerName = snap.data().name || ownerName;
        }
      } catch {
        // ignore if the user doc isn't found
      }

      const docRef = await addDoc(collection(db, "emergencyRequests"), {
        ownerId: user.uid,
        ownerName,
        problem,
        location: location.trim(),
        lat: coords.lat,
        lng: coords.lng,
        phone: phone.trim(),
        urgency,
        description: description.trim(),
        vehicle: vehicle.trim(),
        status: "pending",
        mechanicId: null,
        mechanicName: null,
        createdAt: serverTimestamp()
      });

      setRequestId(docRef.id);
      setSuccess(true);

      setProblem("");
      setLocation("");
      setPhone("");
      setUrgency("high");
      setDescription("");
      setVehicle("");
      setCoords(null);
      setPhoneError("");

    } catch (err) {
      console.error("Emergency request error:", err);
      setError("Unable to submit your request. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="emergency-page">

      {/* Navigation */}
      <nav className="emergency-navbar">
        <Link to="/" className="emergency-brand">
          <span className="emergency-brand-icon">
            <CarFront size={24} />
          </span>
          <span>Auto<span>Connect</span></span>
        </Link>

        <div className="emergency-nav-right">
          <Link to="/owner-dashboard" className="emergency-back-link">
            <ArrowLeft size={16} />
            Dashboard
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="emergency-hero">
        <div className="emergency-hero-content">
          <span className="emergency-eyebrow">
            <span className="emergency-live-dot"></span>
            ROADSIDE ASSISTANCE
          </span>

          <h1>
            Need Help on<br />
            the <span>Road?</span>
          </h1>

          <p>
            Vehicle trouble can happen anytime. Submit an assistance
            request and provide your location so your request can
            be reviewed by the service team.
          </p>

          <div className="emergency-hero-note">
            <AlertTriangle size={19} />
            <span>
              For immediate danger or medical emergencies, contact
              your local emergency services.
            </span>
          </div>
        </div>

        <div className="emergency-hero-visual">
          <div className="emergency-visual-circle">
            <LifeBuoy size={75} />
          </div>
          <span>HELP WHEN YOU NEED IT</span>
        </div>
      </section>

      {/* Main Content */}
      <main className="emergency-main">

        <div className="emergency-section-heading">
          <div>
            <span className="emergency-section-label">
              EMERGENCY REQUEST
            </span>
            <h2>Request Roadside Assistance</h2>
            <p>
              Provide the following details to submit your request.
            </p>
          </div>

          <div className="emergency-secure-label">
            <ShieldCheck size={17} />
            Secure Request
          </div>
        </div>

        <div className="emergency-layout">

          {/* Request Form */}
          <section className="emergency-form-card">

            {success ? (
              <div className="emergency-success">
                <div className="emergency-success-icon">
                  <CheckCircle size={42} />
                </div>

                <span className="emergency-section-label">
                  REQUEST SUBMITTED
                </span>

                <h2>Your Request Has Been Received</h2>

                <p>
                  Your emergency assistance request has been saved.
                  Nearby mechanics can now see your request and accept it.
                </p>

                <div className="emergency-request-reference">
                  <span>Request Reference</span>
                  <strong>{requestId}</strong>
                </div>

                <Link
                  to={`/emergency/${requestId}`}
                  className="emergency-submit-btn"
                  style={{ textDecoration: "none", marginBottom: 12 }}
                >
                  Track My Request <ArrowRight size={17} />
                </Link>

                <button
                  type="button"
                  className="emergency-submit-btn"
                  onClick={() => setSuccess(false)}
                >
                  Submit Another Request <ArrowRight size={17} />
                </button>

                <Link
                  to="/owner-dashboard"
                  className="emergency-success-link"
                >
                  Return to Dashboard
                </Link>
              </div>
            ) : (
              <>
                <div className="emergency-form-heading">
                  <h3>Assistance Details</h3>
                  <p>Fields marked with * are required.</p>
                </div>

                <form onSubmit={handleSubmit} className="emergency-form">

                  {/* Problem */}
                  <div className="emergency-field">
                    <label htmlFor="emergency-problem">
                      What is the problem? *
                    </label>

                    <select
                      id="emergency-problem"
                      value={problem}
                      onChange={(e) => setProblem(e.target.value)}
                      required
                    >
                      <option value="">Select a problem</option>
                      <option value="Engine Breakdown">Engine Breakdown</option>
                      <option value="Flat Tyre">Flat Tyre</option>
                      <option value="Battery Problem">Battery Problem</option>
                      <option value="Accident">Accident</option>
                      <option value="Fuel Problem">Fuel Problem</option>
                      <option value="Vehicle Lockout">Vehicle Lockout</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Vehicle */}
                  <div className="emergency-field">
                    <label htmlFor="emergency-vehicle">
                      Vehicle Details
                    </label>

                    <div className="emergency-input-wrap">
                      <CarFront size={18} />
                      <input
                        id="emergency-vehicle"
                        type="text"
                        placeholder="e.g. Toyota Aqua - CAB 1234"
                        value={vehicle}
                        onChange={(e) => setVehicle(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Location - auto detected */}
                  <div className="emergency-field">
                    <label htmlFor="emergency-location">
                      Current Location *
                    </label>

                    <div className="emergency-input-wrap">
                      <MapPin size={18} />
                      <input
                        id="emergency-location"
                        type="text"
                        placeholder={
                          locating
                            ? "Detecting your location..."
                            : "Enter your current location"
                        }
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={refreshLocation}
                        disabled={locating}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "#E8753E",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: locating ? "wait" : "pointer",
                          whiteSpace: "nowrap",
                          padding: "4px 6px"
                        }}
                      >
                        {locating ? "Locating..." : "Refresh"}
                      </button>
                    </div>

                    {locError && (
                      <span
                        className="emergency-field-hint"
                        style={{ color: "#F0A17B" }}
                      >
                        {locError}
                      </span>
                    )}

                    {coords && !locError && (
                      <span className="emergency-field-hint">
                        GPS locked: {coords.lat.toFixed(5)},{" "}
                        {coords.lng.toFixed(5)}
                      </span>
                    )}

                    {!coords && !locError && !locating && (
                      <span className="emergency-field-hint">
                        Enter a road, town, landmark or nearby address.
                      </span>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="emergency-field">
                    <label htmlFor="emergency-phone">
                      Contact Number *
                    </label>

                    <div className="emergency-input-wrap">
                      <Phone size={18} />
                      <input
                        id="emergency-phone"
                        type="tel"
                        placeholder="Enter your contact number"
                        value={phone}
                        onChange={handlePhoneChange}
                        onBlur={handlePhoneBlur}
                        maxLength={20}
                        required
                      />
                    </div>

                    {/* NEW: phone validation error */}
                    {phoneError && (
                      <span
                        className="emergency-field-hint"
                        style={{ color: "#F0A17B" }}
                      >
                        {phoneError}
                      </span>
                    )}
                  </div>

                  {/* Urgency */}
                  <div className="emergency-field">
                    <label>Urgency Level *</label>

                    <div className="urgency-options">
                      <button
                        type="button"
                        className={`urgency-option ${
                          urgency === "medium" ? "selected medium" : ""
                        }`}
                        onClick={() => setUrgency("medium")}
                      >
                        <span className="urgency-indicator medium-dot"></span>
                        <span>
                          <strong>Medium</strong>
                          <small>Vehicle issue</small>
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`urgency-option ${
                          urgency === "high" ? "selected high" : ""
                        }`}
                        onClick={() => setUrgency("high")}
                      >
                        <span className="urgency-indicator high-dot"></span>
                        <span>
                          <strong>High</strong>
                          <small>Need urgent help</small>
                        </span>
                      </button>

                      <button
                        type="button"
                        className={`urgency-option ${
                          urgency === "critical" ? "selected critical" : ""
                        }`}
                        onClick={() => setUrgency("critical")}
                      >
                        <span className="urgency-indicator critical-dot"></span>
                        <span>
                          <strong>Critical</strong>
                          <small>Unsafe situation</small>
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="emergency-field">
                    <label htmlFor="emergency-description">
                      Describe the Problem
                    </label>

                    <textarea
                      id="emergency-description"
                      placeholder="Explain what happened and what assistance you need..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={5}
                    />
                  </div>

                  {error && (
                    <div className="emergency-error">
                      <AlertTriangle size={17} />
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="emergency-submit-btn"
                    disabled={loading}
                  >
                    {loading
                      ? "Submitting Request..."
                      : "Submit Emergency Request"}
                    {!loading && <ArrowRight size={18} />}
                  </button>

                  <p className="emergency-form-disclaimer">
                    Please check your location and contact number before
                    submitting your request.
                  </p>

                </form>
              </>
            )}

          </section>

          {/* Side Information */}
          <aside className="emergency-sidebar">

            <div className="emergency-info-card">
              <div className="emergency-info-icon">
                <Navigation size={23} />
              </div>
              <h3>Share Your Location</h3>
              <p>
                Provide an accurate location to help the service team
                understand where assistance is needed.
              </p>
            </div>

            <div className="emergency-info-card">
              <div className="emergency-info-icon">
                <Wrench size={23} />
              </div>
              <h3>Explain the Problem</h3>
              <p>
                Select the type of vehicle issue and include useful
                details about what happened.
              </p>
            </div>

            <div className="emergency-info-card">
              <div className="emergency-info-icon">
                <Clock size={23} />
              </div>
              <h3>Request Status</h3>
              <p>
                Your submitted request starts with a pending status.
                Check with the service team for updates.
              </p>
            </div>

            <div className="emergency-warning-card">
              <AlertTriangle size={22} />
              <div>
                <h3>Safety First</h3>
                <p>
                  If possible, move your vehicle to a safe place.
                  Stay away from moving traffic and follow local
                  emergency procedures.
                </p>
              </div>
            </div>

          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="emergency-footer">
        <Link to="/" className="emergency-brand">
          <span className="emergency-brand-icon">
            <CarFront size={21} />
          </span>
          <span>Auto<span>Connect</span></span>
        </Link>

        <p>Connecting Drivers with Better Vehicle Care.</p>
        <span>© 2026 AutoConnect. All rights reserved.</span>
      </footer>

    </div>
  );
}

export default Emergency;