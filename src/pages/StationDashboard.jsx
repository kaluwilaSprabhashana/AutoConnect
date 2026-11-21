import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  serverTimestamp,
  getDoc,
  runTransaction,
} from "firebase/firestore";
import {
  MapPin,
  CheckCircle,
  LifeBuoy,
  Navigation,
  BriefcaseBusiness,
  History,
  LayoutDashboard,
  Wrench,
  Clock,
  Building2,
} from "lucide-react";

import { auth, db } from "../firebase/config";
import useCurrentUser from "../hooks/useCurrentUser";
import StationSidebar from "../components/station/StationSidebar";
import CompanyProfile from "../components/station/CompanyProfile";
import StationServices from "../components/station/StationServices";
import StationAvailability from "../components/station/StationAvailability";
import "./StationDashboard.css";

function StationDashboard() {
  const [activePage, setActivePage] = useState("Overview");
  const navigate = useNavigate();

  const user = useCurrentUser();
  const authReady = user !== undefined;

  const [nearbyRequests, setNearbyRequests] = useState([]);
  const [myActiveJobs, setMyActiveJobs] = useState([]);

  // Watch PENDING requests
  useEffect(() => {
    if (!authReady || !user) return;

    const q = query(
      collection(db, "emergencyRequests"),
      where("status", "==", "pending")
    );

    const unsub = onSnapshot(q, (snap) => {
      setNearbyRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, [authReady, user]);

  // Watch ACCEPTED requests by this station
  useEffect(() => {
    if (!authReady || !user) return;

    const q = query(
      collection(db, "emergencyRequests"),
      where("stationId", "==", user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      setMyActiveJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, [authReady, user]);

  const acceptRequest = async (req) => {
    if (!window.confirm("Accept this request for your station?")) return;
    if (!user) return;

    try {
      let stationName = "Service Station";
      const meSnap = await getDoc(doc(db, "serviceStations", user.uid));
      if (meSnap.exists()) stationName = meSnap.data().companyName || stationName;

      await runTransaction(db, async (tx) => {
        const ref = doc(db, "emergencyRequests", req.id);
        const snap = await tx.get(ref);

        if (!snap.exists()) throw new Error("Request no longer exists.");
        if (snap.data().status !== "pending") {
          throw new Error("Request already taken.");
        }

        tx.update(ref, {
          status: "accepted",
          stationId: user.uid,
          mechanicId: null, // Ensure it's a station job
          stationName,
          acceptedAt: serverTimestamp(),
        });
      });

      alert("Request accepted. Check Current Jobs.");
    } catch (err) {
      alert(err.message || "Unable to accept.");
    }
  };

  const completeRequest = async (req) => {
    if (!window.confirm("Mark this job as completed?")) return;
    try {
      await updateDoc(doc(db, "emergencyRequests", req.id), {
        status: "completed",
        completedAt: serverTimestamp(),
      });
      alert("Job completed.");
    } catch (err) {
      alert("Unable to complete job.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <div className="station-dashboard">
      <StationSidebar
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={handleLogout}
      />

      <main className="station-main">
        <div className="station-topbar">
          <div>
            <h1>{activePage}</h1>
            <p>Welcome to your AutoConnect Station Portal.</p>
          </div>
          <div className="station-user">Service Station</div>
        </div>

        {/* ================= OVERVIEW ================= */}
        {activePage === "Overview" && (
          <>
            <div className="station-stats">
              <div className="station-stat-card">
                <p>Incoming Requests</p>
                <h2>{nearbyRequests.length}</h2>
              </div>
              <div className="station-stat-card">
                <p>Active Jobs</p>
                <h2>
                  {myActiveJobs.filter((j) => j.status === "in-progress" || j.status === "accepted").length}
                </h2>
              </div>
              <div className="station-stat-card">
                <p>Completed Jobs</p>
                <h2>
                  {myActiveJobs.filter((j) => j.status === "completed").length}
                </h2>
              </div>
            </div>

            <div className="station-content-card" style={{ marginBottom: 20 }}>
              <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <LifeBuoy size={18} /> Incoming Requests
              </h2>
              <p className="station-empty-message" style={{ marginBottom: 12 }}>
                Pending roadside assistance requests. Accept one to help the owner.
              </p>

              {nearbyRequests.length === 0 ? (
                <p className="station-empty-message">No incoming requests right now.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {nearbyRequests.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        padding: 14,
                        background: "#0f172a",
                        border: "1px solid #334155",
                        borderRadius: 10,
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <strong>{r.problem}</strong>
                        <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                          <MapPin size={12} /> {r.location}
                        </p>
                        <p style={{ fontSize: 12, color: "#94a3b8" }}>
                          Urgency: {r.urgency} · {r.ownerName || "Owner"}
                        </p>
                      </div>
                      <button
                        onClick={() => acceptRequest(r)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "9px 14px",
                          background: "#2563eb",
                          border: "none",
                          borderRadius: 8,
                          color: "white",
                          fontWeight: 600,
                          cursor: "pointer",
                          height: "fit-content",
                        }}
                      >
                        <CheckCircle size={15} /> Accept
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================= COMPONENTS ================= */}
        {activePage === "Company Profile" && <CompanyProfile />}
        {activePage === "Our Services" && <StationServices />}
        {activePage === "Availability" && <StationAvailability />}

        {/* ================= CURRENT JOBS ================= */}
        {activePage === "Current Jobs" && (
          <div className="station-content-card">
            <h2>Current Jobs</h2>
            <p className="station-empty-message">
              Jobs your station has accepted and is currently working on.
            </p>

            <div className="station-jobs-list">
              {myActiveJobs.filter((j) => j.status === "accepted" || j.status === "in-progress").length === 0 ? (
                <p className="station-empty-message">No active jobs available.</p>
              ) : (
                myActiveJobs
                  .filter((j) => j.status === "accepted" || j.status === "in-progress")
                  .map((job) => (
                    <div className="station-job-card" key={job.id}>
                      <strong>{job.problem}</strong>
                      <p className="station-job-line">Owner: {job.ownerName || "Owner"}</p>
                      <p className="station-job-line">Customer Phone: {job.phone || "Not provided"}</p>
                      <p className="station-job-line">Location: {job.location}</p>

                      <span className={`station-job-status ${job.status}`}>
                        {job.status}
                      </span>

                      <button
                        className="station-complete-btn"
                        onClick={() => completeRequest(job)}
                        style={{ marginTop: 10 }}
                      >
                        Mark as Completed
                      </button>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* ================= COMPLETED JOBS ================= */}
        {activePage === "Job History" && (
          <div className="station-content-card">
            <h2>Completed Job History</h2>
            <div className="station-jobs-list">
              {myActiveJobs.filter((j) => j.status === "completed").length === 0 ? (
                <p className="station-empty-message">No completed jobs yet.</p>
              ) : (
                myActiveJobs
                  .filter((j) => j.status === "completed")
                  .map((job) => (
                    <div className="station-job-card" key={job.id}>
                      <strong>{job.problem}</strong>
                      <p className="station-job-line">Owner: {job.ownerName || "Owner"}</p>
                      <p className="station-job-line">Location: {job.location}</p>
                      <span className="station-job-status completed">Completed</span>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default StationDashboard;