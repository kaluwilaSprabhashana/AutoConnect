import { useState } from "react";
import { auth, db } from "../../firebase/config";
import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import "./MechanicAvailability.css";

function MechanicAvailability() {
  const [isAvailable, setIsAvailable] = useState(true);

  const [workingDays, setWorkingDays] = useState([]);

  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("17:00");

  const days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];

  const handleDayChange = (day) => {
    if (workingDays.includes(day)) {
      setWorkingDays(
        workingDays.filter((item) => item !== day)
      );
    } else {
      setWorkingDays([...workingDays, day]);
    }
  };

  const saveAvailability = async () => {
    try {
      const user = auth.currentUser;

      if (!user) {
        alert("Please log in first.");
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

  return (
    <div className="mechanic-availability">
      <div className="availability-heading">
        <h2>My Availability</h2>
        <p>Manage your working days and hours.</p>
      </div>

      <div className="availability-card">
        <h3>Availability Status</h3>

        <label>
          <input
            type="checkbox"
            checked={isAvailable}
            onChange={(e) =>
              setIsAvailable(e.target.checked)
            }
          />
          Available for service requests
        </label>

        <h3>Working Days</h3>

        <div className="availability-days">
          {days.map((day) => (
            <label key={day}>
              <input
                type="checkbox"
                checked={workingDays.includes(day)}
                onChange={() => handleDayChange(day)}
              />
              {day}
            </label>
          ))}
        </div>

        <h3>Working Hours</h3>

        <div className="availability-time">
          <div>
            <label>Start Time</label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>

          <div>
            <label>End Time</label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        </div>

        <button
          className="availability-save-button"
          onClick={saveAvailability}
        >
          Save Availability
        </button>
      </div>
    </div>
  );
}

export default MechanicAvailability;