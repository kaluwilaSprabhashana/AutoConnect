import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";

import { auth } from "../firebase/config";
import MechanicSidebar from "../components/mechanic/MechanicSidebar";
import MechanicProfile from "../components/mechanic/MechanicProfile";
import MechanicSkills from "../components/mechanic/MechanicSkills";
import MechanicAvailability from "../components/mechanic/MechanicAvailability";

import "./MechanicDashboard.css";

function MechanicDashboard() {
  const [activePage, setActivePage] = useState("Overview");
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <div className="mechanic-dashboard">
      <MechanicSidebar
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={handleLogout}
      />

      <main className="mechanic-main">
        <div className="mechanic-topbar">
          <div>
            <h1>{activePage}</h1>
            <p>Welcome to your AutoConnect mechanic portal.</p>
          </div>

          <div className="mechanic-user">
            Individual Mechanic
          </div>
        </div>

        {activePage === "Overview" && (
          <>
            <div className="mechanic-stats">
              <div className="mechanic-stat-card">
                <p>New Requests</p>
                <h2>05</h2>
              </div>

              <div className="mechanic-stat-card">
                <p>Active Jobs</p>
                <h2>03</h2>
              </div>

              <div className="mechanic-stat-card">
                <p>Completed Jobs</p>
                <h2>28</h2>
              </div>

              <div className="mechanic-stat-card">
                <p>Total Earnings</p>
                <h2>Rs. 45,000</h2>
              </div>
            </div>

            <div className="mechanic-content-card">
              <h2>Recent Service Requests</h2>
              <p className="mechanic-empty-message">
                Your recent service requests will appear here.
              </p>
            </div>
          </>
        )}

        {activePage === "My Profile" && <MechanicProfile />}
        {activePage === "My Skills" && <MechanicSkills />}
        {activePage === "Availability" && <MechanicAvailability />}

         {activePage !== "Overview" && activePage !== "My Profile" && (
         <div className="mechanic-content-card">
         <h2>{activePage}</h2>
         <p className="mechanic-empty-message">
         The {activePage} section will be developed in the next stages.
        </p>
        </div>
         )}
      </main>
    </div>
  );
}

export default MechanicDashboard;