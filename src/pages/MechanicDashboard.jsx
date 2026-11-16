import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import {
  collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, getDoc,
} from "firebase/firestore";
import { MapPin, RefreshCw, CheckCircle, LifeBuoy } from "lucide-react";

import { auth, db } from "../firebase/config";
import MechanicSidebar from "../components/mechanic/MechanicSidebar";
import MechanicProfile from "../components/mechanic/MechanicProfile";
import MechanicSkills from "../components/mechanic/MechanicSkills";
import MechanicAvailability from "../components/mechanic/MechanicAvailability";
import MapView from "../components/MapView";
import "./MechanicDashboard.css";

function MechanicDashboard() {
  const [activePage, setActivePage] = useState("Overview");
  const navigate = useNavigate();

  const [nearbyRequests, setNearbyRequests] = useState([]);
  const [mechanicLocation, setMechanicLocation] = useState(null);
  const [locating, setLocating] = useState(false);

  // Load mechanic saved location on mount
  useEffect(() => {
    const u = auth.currentUser;
    if (!u) return;
    getDoc(doc(db, "mechanics", u.uid)).then((s) => {
      if (s.exists() && s.data().location) setMechanicLocation(s.data().location);
    });
  }, []);

  // Watch pending emergency requests
  useEffect(() => {
    const u = auth.currentUser;
    if (!u) return;
    const q = query(
      collection(db, "emergencyRequests"),
      where("status", "==", "pending")
    );
    const unsub = onSnapshot(q, (snap) => {
      setNearbyRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const saveLocation = () => {
    if (!navigator.geolocation) return alert("Geolocation not supported.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const u = auth.currentUser;
        if (!u) return;
        const payload = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `GPS: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
          updatedAt: new Date().toISOString(),
        };
        await updateDoc(doc(db, "mechanics", u.uid), {
          location: payload,
          locationUpdatedAt: serverTimestamp(),
        });
        setMechanicLocation(payload);
        setLocating(false);
      },
      () => {
        alert("Location access denied.");
        setLocating(false);
      },
      { enableHighAccuracy: true }
    );
  };

  const acceptRequest = async (req) => {
    const u = auth.currentUser;
    if (!u) return;
    // pull mechanic name
    let mechanicName = "Mechanic";
    try {
      const snap = await getDoc(doc(db, "mechanics", u.uid));
      if (snap.exists()) mechanicName = snap.data().fullName || mechanicName;
    } catch { /* ignore */ }
    await updateDoc(doc(db, "emergencyRequests", req.id), {
      status: "accepted",
      mechanicId: u.uid,
      mechanicName,
      acceptedAt: serverTimestamp(),
    });
    alert("Request accepted. The owner can now track you on the map.");
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const filteredNearby = nearbyRequests;

  const markers = [];
  const mCoords = mechanicLocation;
  if (mCoords?.lat) markers.push({ id: "mech", lat: mCoords.lat, lng: mCoords.lng, label: "You", color: "#42C98A" });
  filteredNearby.forEach((r) => {
    if (r.lat && r.lng) markers.push({ id: r.id, lat: r.lat, lng: r.lng, label: `Emergency: ${r.problem}`, color: "#E8753E" });
  });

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
          <div className="mechanic-user">Individual Mechanic</div>
        </div>

        {activePage === "Overview" && (
          <>
            <div className="mechanic-stats">
              <div className="mechanic-stat-card"><p>New Requests</p><h2>{nearbyRequests.length}</h2></div>
              <div className="mechanic-stat-card"><p>Active Jobs</p><h2>03</h2></div>
              <div className="mechanic-stat-card"><p>Completed Jobs</p><h2>28</h2></div>
              <div className="mechanic-stat-card"><p>Total Earnings</p><h2>Rs. 45,000</h2></div>
            </div>

            <div className="mechanic-content-card" style={{ marginBottom: 20 }}>
              <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <LifeBuoy size={18} /> Nearby Emergency Requests
              </h2>
              <p className="mechanic-empty-message" style={{ marginBottom: 12 }}>
                Pending roadside assistance requests. Accept one to help the owner.
              </p>

              {filteredNearby.length === 0 ? (
                <p className="mechanic-empty-message">No pending requests right now.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {filteredNearby.map((r) => (
                    <div key={r.id} style={{
                      padding: 14, background: "#0f172a",
                      border: "1px solid #334155", borderRadius: 10,
                      display: "flex", justifyContent: "space-between",
                      gap: 12, flexWrap: "wrap"
                    }}>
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
                          display: "inline-flex", alignItems: "center", gap: 6,
                          padding: "9px 14px", background: "#2563eb",
                          border: "none", borderRadius: 8, color: "white",
                          fontWeight: 600, cursor: "pointer", height: "fit-content"
                        }}
                      >
                        <CheckCircle size={15} /> Accept
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mechanic-content-card">
              <h2>My Location</h2>
              <p className="mechanic-empty-message" style={{ marginBottom: 12 }}>
                Owners can see your live location when you accept their request.
              </p>

              <button
                onClick={saveLocation}
                disabled={locating}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "10px 16px", background: "#0284c7", color: "white",
                  border: "none", borderRadius: 8, fontWeight: 600,
                  cursor: locating ? "wait" : "pointer", marginBottom: 14
                }}
              >
                <RefreshCw size={15} className={locating ? "spin-anim" : ""} />
                {locating ? "Detecting..." : "Update My Location"}
              </button>

              {mechanicLocation && (
                <>
                  <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 10 }}>
                    Saved location: {mechanicLocation.label}
                  </p>
                  <MapView
                    markers={[{ id: "me", lat: mechanicLocation.lat, lng: mechanicLocation.lng, label: "You", color: "#42C98A" }]}
                    height={300}
                  />
                </>
              )}
              {!mechanicLocation && (
                <p style={{ fontSize: 12, color: "#94a3b8" }}>
                  No location saved yet. Click "Update My Location" above.
                </p>
              )}
            </div>
          </>
        )}

        {activePage === "My Profile" && <MechanicProfile />}
        {activePage === "My Skills" && <MechanicSkills />}
        {activePage === "Availability" && <MechanicAvailability />}

        {activePage !== "Overview" &&
          activePage !== "My Profile" &&
          activePage !== "My Skills" &&
          activePage !== "Availability" && (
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