import { useEffect, useState } from "react";
import { db } from "../../firebase/config";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import useCurrentUser from "../../hooks/useCurrentUser";
import "./StationAvailability.css";

function StationAvailability() {
  const user = useCurrentUser();
  const ready = user !== undefined;

  const [isAvailable, setIsAvailable] = useState(true);
  const [workingDays, setWorkingDays] = useState([]);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("17:00");
  const [loading, setLoading] = useState(true);

  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  useEffect(() => {
    if (!ready || !user) {
      if (ready) setLoading(false);
      return;
    }
    getDoc(doc(db, "serviceStations", user.uid))
      .then((snap) => {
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
      .finally(() => setLoading(false));
  }, [ready, user]);

  const saveAvailability = async () => {
    if (!user) return;
    if (startTime >= endTime) return alert("End time must be after start time.");

    try {
      await setDoc(doc(db, "serviceStations", user.uid), {
        availability: { isAvailable, workingDays, startTime, endTime },
        availabilityUpdatedAt: serverTimestamp(),
      }, { merge: true });
      alert("Availability saved!");
    } catch (err) {
      alert("Failed to save.");
    }
  };

  if (loading) return <p>Loading availability...</p>;

  return (
    <div className="station-availability">
      <h2>Station Availability</h2>
      <p className="sub">Manage your station's operating hours.</p>

      <div className="availability-card">
        <label>
          <input type="checkbox" checked={isAvailable} onChange={(e) => setIsAvailable(e.target.checked)} />
          Station is Open for Service
        </label>

        <h3>Working Days</h3>
        <div className="days-grid">
          {days.map((day) => (
            <label key={day}>
              <input
                type="checkbox"
                checked={workingDays.includes(day)}
                onChange={() => {
                  if (workingDays.includes(day)) setWorkingDays(workingDays.filter(d => d !== day));
                  else setWorkingDays([...workingDays, day]);
                }}
              />
              {day}
            </label>
          ))}
        </div>

        <h3>Operating Hours</h3>
        <div className="time-row">
          <div>
            <label>Opens At</label>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </div>
          <div>
            <label>Closes At</label>
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
        </div>

        <button className="save-btn" onClick={saveAvailability}>Save Availability</button>
      </div>
    </div>
  );
}

export default StationAvailability;