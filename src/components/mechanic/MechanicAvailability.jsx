import { useEffect, useState } from "react";
import { db } from "../../firebase/config";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import useCurrentUser from "../../hooks/useCurrentUser";
import { Clock, Calendar, CheckCircle, XCircle } from "lucide-react";
import "./MechanicAvailability.css";

function MechanicAvailability() {
  const user = useCurrentUser();
  const ready = user !== undefined;

  const [isAvailable, setIsAvailable] = useState(true);
  const [workingDays, setWorkingDays] = useState([]);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("17:00");
  const [loading, setLoading] = useState(true);

  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    getDoc(doc(db, "mechanics", user.uid))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const a = snap.data().availability;
          if (a) {
            setIsAvailable(a.isAvailable ?? true);
            setWorkingDays(a.workingDays || []);
            setStartTime(a.startTime || "08:00");
            setEndTime(a.endTime || "17:00");
          }
        }
      })
      .catch((err) => console.error("Availability load error:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  const handleDayChange = (day) => {
    if (workingDays.includes(day)) {
      setWorkingDays(workingDays.filter((item) => item !== day));
    } else {
      setWorkingDays([...workingDays, day]);
    }
  };

  const saveAvailability = async () => {
    try {
      if (!user) {
        alert("Please log in first.");
        return;
      }

      if (startTime >= endTime) {
        alert("End time must be after start time.");
        return;
      }

      await setDoc(
        doc(db, "mechanics", user.uid),
        {
          availability: {
            isAvailable,
            workingDays,
            startTime,
            endTime,
          },
          availabilityUpdatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      alert("Availability saved successfully!");
    } catch (error) {
      console.error("Availability save error:", error);
      alert("Failed to save availability.");
    }
  };

  if (!ready || loading) {
    return (
      <div className="mechanic-availability">
        <div className="availability-heading">
          <h2>My Availability</h2>
          <p>Loading your availability...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mechanic-availability">
      <div className="availability-heading">
        <h2>My Availability</h2>
        <p>Manage your working days and hours.</p>
      </div>

      <div className="availability-layout">
        {/* LEFT COLUMN: Status & Side Card */}
        <div className="availability-side-panel">
          <div className={`status-card ${isAvailable ? "is-online" : "is-offline"}`}>
            <div className="status-icon-wrapper">
              {isAvailable ? <CheckCircle size={32} /> : <XCircle size={32} />}
            </div>
            <h3>{isAvailable ? "You are Online" : "You are Offline"}</h3>
            <p>
              {isAvailable
                ? "You are currently visible to owners and can receive service requests."
                : "You will not receive any new service requests until you go online."}
            </p>
          </div>

          <div className="side-info-card">
            <h4>Current Schedule</h4>
            <div className="info-row">
              <Calendar size={16} />
              <span>{workingDays.length} days a week</span>
            </div>
            <div className="info-row">
              <Clock size={16} />
              <span>
                {startTime} - {endTime}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Main Form */}
        <div className="availability-main">
          <div className="availability-card">
            <h3 className="section-title">Availability Status</h3>
            <label className="custom-toggle-label">
              <div className="toggle-switch">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                />
                <span className="slider round"></span>
              </div>
              <span className="toggle-text">Available for service requests</span>
            </label>

            <h3 className="section-title">Working Days</h3>
            <div className="availability-days-grid">
              {days.map((day) => (
                <button
                  key={day}
                  type="button"
                  className={`day-chip ${workingDays.includes(day) ? "active" : ""}`}
                  onClick={() => handleDayChange(day)}
                >
                  {day}
                </button>
              ))}
            </div>

            <h3 className="section-title">Working Hours</h3>
            <div className="availability-time-grid">
              <div className="time-input-group">
                <label>Start Time</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>

              <div className="time-input-group">
                <label>End Time</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>

            <div className="availability-actions">
              <button
                className="availability-save-button"
                onClick={saveAvailability}
              >
                Save Availability
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MechanicAvailability;