import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import {
  collection, query, where, onSnapshot, doc, updateDoc, 
  serverTimestamp, getDoc, runTransaction
} from "firebase/firestore";
import {
  MapPin, CheckCircle, LifeBuoy, CalendarCheck, Clock,
  Building2, Wrench, CalendarDays, Menu, X
} from "lucide-react";

import { auth, db } from "../firebase/config";
import useCurrentUser from "../hooks/useCurrentUser";
import StationSidebar from "../components/station/StationSidebar";
import CompanyProfile from "../components/station/CompanyProfile";
import StationServices from "../components/station/StationServices";
import StationAvailability from "../components/station/StationAvailability";
import TopbarProfile from "../components/TopbarProfile";
import VerificationBanner from "../components/VerificationBanner";
import "./StationDashboard.css";

function StationDashboard() {
  const [activePage, setActivePage] = useState("Overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false); // Mobile menu state
  const navigate = useNavigate();

  const user = useCurrentUser();
  const authReady = user !== undefined;

  const [nearbyRequests, setNearbyRequests] = useState([]);
  const [myActiveJobs, setMyActiveJobs] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [bookingHistory, setBookingHistory] = useState([]);
  const [slotTimes, setSlotTimes] = useState({}); 

  useEffect(() => {
    if (!authReady || !user) return;
    const q = query(collection(db, "emergencyRequests"), where("status", "==", "pending"));
    const unsub = onSnapshot(q, (snap) => {
      setNearbyRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user) return;
    const q = query(collection(db, "emergencyRequests"), where("stationId", "==", user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setMyActiveJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user) return;
    const q = query(collection(db, "bookings"), where("stationId", "==", user.uid), where("status", "==", "Pending"));
    const unsub = onSnapshot(q, (snap) => {
      setPendingBookings(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user) return;
    const q = query(collection(db, "bookings"), where("stationId", "==", user.uid), where("status", "==", "Confirmed"));
    const unsub = onSnapshot(q, (snap) => {
      setBookingHistory(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [authReady, user]);

  const acceptRequest = async (req) => {
    if (!window.confirm("Accept this emergency request?")) return;
    if (!user) return;
    try {
      let stationName = "Service Station";
      const meSnap = await getDoc(doc(db, "serviceStations", user.uid));
      if (meSnap.exists()) stationName = meSnap.data().companyName || stationName;
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "emergencyRequests", req.id);
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error("Request no longer exists.");
        if (snap.data().status !== "pending") throw new Error("Request already taken.");
        tx.update(ref, { status: "accepted", stationId: user.uid, mechanicId: null, stationName, acceptedAt: serverTimestamp() });
      });
      alert("Request accepted.");
    } catch (err) { alert(err.message || "Unable to accept."); }
  };

  const completeRequest = async (req) => {
    if (!window.confirm("Mark this job as completed?")) return;
    try {
      await updateDoc(doc(db, "emergencyRequests", req.id), { status: "completed", completedAt: serverTimestamp() });
      alert("Job completed.");
    } catch (err) { alert("Unable to complete job."); }
  };

  const handleConfirmSlot = async (bookingId) => {
    const timeSlot = slotTimes[bookingId];
    if (!timeSlot) return alert("Please enter a time slot first.");
    try {
      await updateDoc(doc(db, "bookings", bookingId), {
        status: "Confirmed",
        confirmedTime: timeSlot,
        confirmedAt: serverTimestamp(),
      });
      alert("Booking confirmed and moved to history!");
    } catch (err) { alert("Failed to confirm booking."); }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) { console.error("Logout error:", error); }
  };

  // Define Topbar items
  const topbarItems = [
    { label: "Company Profile", icon: <Building2 size={18} />, page: "Company Profile" },
    { label: "Our Services", icon: <Wrench size={18} />, page: "Our Services" },
    { label: "Availability", icon: <Clock size={18} />, page: "Availability" },
    { label: "Booking Requests", icon: <CalendarCheck size={18} />, page: "Booking Requests" },
    { label: "Booking History", icon: <CalendarDays size={18} />, page: "Booking History" },
  ];

  return (
    <div className="station-dashboard">
      <StationSidebar 
        activePage={activePage} 
        setActivePage={setActivePage} 
        onLogout={handleLogout} 
        isOpen={mobileMenuOpen} 
        onClose={() => setMobileMenuOpen(false)} 
      />

      <main className="station-main">
        <div className="station-topbar">
          {/* LEFT: Hamburger + Title */}
          <div className="topbar-left-group">
            <button 
              className="station-mobile-toggle" 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <div>
              <h1>{activePage}</h1>
              <p>Welcome to your AutoConnect Station Portal.</p>
            </div>
          </div>
          
          {/* RIGHT: Profile */}
          <div className="topbar-right-group">
            <TopbarProfile 
              userName="Station Account" 
              userRole="Service Station" 
              menuItems={topbarItems} 
              onNavigate={setActivePage} 
            />
          </div>
        </div>

        {/* Verification Banner */}
        {user && <VerificationBanner uid={user.uid} collectionName="serviceStations" />}

        {activePage === "Overview" && (
          <>
            <div className="station-stats">
              <div className="station-stat-card"><p>Incoming Emergencies</p><h2>{nearbyRequests.length}</h2></div>
              <div className="station-stat-card"><p>Active Jobs</p><h2>{myActiveJobs.filter((j) => j.status === "in-progress" || j.status === "accepted").length}</h2></div>
              <div className="station-stat-card"><p>Pending Bookings</p><h2>{pendingBookings.length}</h2></div>
            </div>

            <div className="station-content-card" style={{ marginBottom: 20 }}>
              <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><LifeBuoy size={18} /> Live Emergency Requests</h2>
              {nearbyRequests.length === 0 ? (
                <p className="station-empty-message">No emergency requests right now.</p>
              ) : (
                <div className="station-jobs-list">
                  {nearbyRequests.map((r) => (
                    <div className="station-job-card" key={r.id}>
                      <strong>{r.problem}</strong>
                      <p className="station-job-line"><MapPin size={14} /> {r.location}</p>
                      <p className="station-job-line">Urgency: {r.urgency}</p>
                      <button className="station-complete-btn" onClick={() => acceptRequest(r)}>Accept Emergency</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="station-content-card">
              <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><CalendarCheck size={18} /> Live Pending Bookings</h2>
              {pendingBookings.length === 0 ? (
                <p className="station-empty-message">No pending service bookings right now.</p>
              ) : (
                <div className="station-jobs-list">
                  {pendingBookings.map((b) => (
                    <div className="station-job-card" key={b.id}>
                      <strong>{b.serviceName}</strong>
                      <p className="station-job-line">Customer: {b.vehicleLabel}</p>
                      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                         <input type="text" placeholder="Assign time" value={slotTimes[b.id] || ""}
                            onChange={(e) => setSlotTimes({ ...slotTimes, [b.id]: e.target.value })}
                            style={{ padding: 8, borderRadius: 6, border: "1px solid #334155", background: "#0f172a", color: "white", flex: 1 }}
                          />
                          <button className="station-complete-btn" onClick={() => handleConfirmSlot(b.id)}>Confirm</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activePage === "Company Profile" && <CompanyProfile />}
        {activePage === "Our Services" && <StationServices />}
        {activePage === "Availability" && <StationAvailability />}

        {activePage === "Booking Requests" && (
          <div className="station-content-card">
            <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><CalendarCheck size={18} /> Pending Service Bookings</h2>
            <div className="station-jobs-list">
              {pendingBookings.length === 0 ? (
                <p className="station-empty-message">No pending bookings right now.</p>
              ) : pendingBookings.map((b) => (
                  <div className="station-job-card" key={b.id}>
                    <strong>{b.serviceName}</strong>
                    <p className="station-job-line">Customer: {b.vehicleLabel}</p>
                    <p className="station-job-line">Requested: {b.requestedDate} at {b.requestedTime}</p>
                    <div style={{ marginTop: 15, padding: 12, background: "#0f172a", borderRadius: 8 }}>
                      <div style={{ display: "flex", gap: 10 }}>
                        <input type="text" placeholder="10:30 AM" value={slotTimes[b.id] || ""} onChange={(e) => setSlotTimes({ ...slotTimes, [b.id]: e.target.value })} style={{ flex: 1, padding: 8, borderRadius: 6, border: "1px solid #334155", background: "#1e293b", color: "white" }} />
                        <button onClick={() => handleConfirmSlot(b.id)} className="station-complete-btn">Confirm Slot</button>
                      </div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        )}

        {activePage === "Booking History" && (
          <div className="station-content-card">
            <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}><Clock size={18} /> Confirmed Bookings</h2>
            <div className="station-jobs-list">
              {bookingHistory.length === 0 ? (
                <p className="station-empty-message">No confirmed bookings yet.</p>
              ) : bookingHistory.map((b) => (
                  <div className="station-job-card" key={b.id}>
                    <strong>{b.serviceName}</strong>
                    <p className="station-job-line">Customer: {b.vehicleLabel}</p>
                    <div style={{ marginTop: 12, padding: 12, background: "rgba(66, 201, 138, 0.1)", border: "1px solid rgba(66, 201, 138, 0.3)", borderRadius: 8 }}>
                      <p style={{ margin: 0, color: "#42C98A", fontWeight: "bold" }}>Confirmed Time: {b.confirmedTime}</p>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        )}

        {activePage === "Current Jobs" && (
          <div className="station-content-card">
            <h2>Current Emergency Jobs</h2>
            <div className="station-jobs-list">
              {myActiveJobs.filter((j) => j.status === "accepted" || j.status === "in-progress").length === 0 ? (
                <p className="station-empty-message">No active emergency jobs.</p>
              ) : myActiveJobs.filter((j) => j.status === "accepted" || j.status === "in-progress").map((job) => (
                    <div className="station-job-card" key={job.id}>
                      <strong>{job.problem}</strong>
                      <p className="station-job-line">Owner: {job.ownerName || "Owner"}</p>
                      <p className="station-job-line">Location: {job.location}</p>
                      <button className="station-complete-btn" onClick={() => completeRequest(job)} style={{ marginTop: 10 }}>Mark as Completed</button>
                    </div>
                  ))
              }
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default StationDashboard;