import { useEffect, useRef, useState } from "react";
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
  setDoc,
  runTransaction,
  arrayUnion,
} from "firebase/firestore";
import {
  MapPin,
  CheckCircle,
  LifeBuoy,
  Navigation,
  Radio,
  Power,
  User,
  Wrench,
  BriefcaseBusiness,
  Clock,
  Menu,
  X,
} from "lucide-react";

import { auth, db } from "../firebase/config";
import useCurrentUser from "../hooks/useCurrentUser";
import MechanicSidebar from "../components/mechanic/MechanicSidebar";
import MechanicProfile from "../components/mechanic/MechanicProfile";
import MechanicSkills from "../components/mechanic/MechanicSkills";
import MechanicAvailability from "../components/mechanic/MechanicAvailability";
import MapView from "../components/MapView";
import "./MechanicDashboard.css";
import TopbarProfile from "../components/TopbarProfile";
import VerificationBanner from "../components/VerificationBanner";

// Haversine — distance in KM between two GPS points
function distanceKm(a, b) {
  if (!a || !b) return null;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return (R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s))).toFixed(2);
}

function MechanicDashboard() {
  const [activePage, setActivePage] = useState("Overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false); // Mobile menu state
  const navigate = useNavigate();

  const user = useCurrentUser();
  const authReady = user !== undefined;

  const [nearbyRequests, setNearbyRequests] = useState([]);
  const [myActiveJobs, setMyActiveJobs] = useState([]);
  const [rejectedRequests, setRejectedRequests] = useState([]);

  const [mechanicLocation, setMechanicLocation] = useState(null);

  const [sharing, setSharing] = useState(false);
  const watchRef = useRef(null);
  const [requestTab, setRequestTab] = useState("new");
  const [historyFilter, setHistoryFilter] = useState("all");

  // Load saved mechanic location when auth resolves
  useEffect(() => {
    if (!authReady || !user) return;
    getDoc(doc(db, "mechanics", user.uid))
      .then((s) => {
        if (s.exists() && s.data().location) {
          setMechanicLocation(s.data().location);
        }
      })
      .catch((err) => console.error("Location load error:", err));
  }, [authReady, user]);

  // Watch PENDING requests; split into "nearby" and "rejected"
  useEffect(() => {
    if (!authReady || !user) return;

    const q = query(
      collection(db, "emergencyRequests"),
      where("status", "==", "pending")
    );

    const unsub = onSnapshot(q, (snap) => {
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const rejectedByMe = all.filter((r) =>
        (r.rejectedBy || []).includes(user.uid)
      );
      const notRejectedByMe = all.filter(
        (r) => !(r.rejectedBy || []).includes(user.uid)
      );
      setRejectedRequests(rejectedByMe);
      setNearbyRequests(notRejectedByMe);
    });

    return () => unsub();
  }, [authReady, user]);

  // Watch requests accepted BY THIS MECHANIC (active jobs)
  useEffect(() => {
    if (!authReady || !user) return;

    const q = query(
      collection(db, "emergencyRequests"),
      where("mechanicId", "==", user.uid)
    );

    const unsub = onSnapshot(q, (snap) => {
      setMyActiveJobs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => unsub();
  }, [authReady, user]);

  // Stop live sharing on unmount
  useEffect(() => {
    return () => {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
    };
  }, []);

  // Toggle live location sharing
  const toggleShare = async () => {
    if (!user) return;

    if (sharing) {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
      setSharing(false);
      return;
    }

    if (!navigator.geolocation) {
      return alert("Geolocation is not supported by this browser.");
    }

    setSharing(true);

    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const payload = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `Live: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
          updatedAt: new Date().toISOString(),
        };
        try {
          await setDoc(
            doc(db, "mechanics", user.uid),
            {
              location: payload,
              locationUpdatedAt: serverTimestamp(),
              liveTracking: true,
            },
            { merge: true }
          );
          setMechanicLocation(payload);
        } catch (err) {
          console.error("Live location update failed:", err);
        }
      },
      (err) => {
        console.error("watchPosition error:", err);
        alert("Unable to share location. Please allow access.");
        setSharing(false);
        if (watchRef.current !== null) {
          navigator.geolocation.clearWatch(watchRef.current);
          watchRef.current = null;
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  };

  const acceptRequest = async (req) => {
    if (!window.confirm("Are you sure you want to accept this request?")) return;
    if (!user) return;

    try {
      let mechanicName = "Mechanic";
      const meSnap = await getDoc(doc(db, "mechanics", user.uid));
      if (meSnap.exists()) mechanicName = meSnap.data().fullName || mechanicName;

      await runTransaction(db, async (tx) => {
        const ref = doc(db, "emergencyRequests", req.id);
        const snap = await tx.get(ref);

        if (!snap.exists()) throw new Error("Request no longer exists.");
        if (snap.data().status !== "pending") {
          throw new Error("This request was already taken by another mechanic.");
        }

        tx.update(ref, {
          status: "accepted",
          mechanicId: user.uid,
          mechanicName,
          acceptedAt: serverTimestamp(),
        });
      });

      alert("Request accepted. You can now start it from My Jobs.");
    } catch (err) {
      console.error("Accept error:", err);
      alert(err.message || "Unable to accept request.");
    }
  };

  const rejectRequest = async (req) => {
    if (!window.confirm("Are you sure you want to reject this request?")) return;
    if (!user) return;

    try {
      await updateDoc(doc(db, "emergencyRequests", req.id), {
        rejectedBy: arrayUnion(user.uid),
      });
      alert("Request rejected successfully.");
    } catch (error) {
      console.error("Reject request error:", error);
      alert("Unable to reject request.");
    }
  };

  const startJob = async (req) => {
    try {
      await updateDoc(doc(db, "emergencyRequests", req.id), {
        status: "in-progress",
        startedAt: serverTimestamp(),
      });
      alert("Job started successfully!");
    } catch (error) {
      console.error("Start job error:", error);
      alert("Unable to start job.");
    }
  };

  const completeRequest = async (req) => {
    if (!window.confirm("Mark this job as completed?")) return;

    try {
      await updateDoc(doc(db, "emergencyRequests", req.id), {
        status: "completed",
        completedAt: serverTimestamp(),
      });
      alert("Job marked as completed.");
    } catch (err) {
      console.error("completeRequest error:", err);
      alert("Unable to complete job.");
    }
  };

  const handleLogout = async () => {
    try {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Markers used in the "Track Owner" map
  function buildTrackMarkers(job) {
    const markers = [];
    if (job?.lat && job?.lng) {
      markers.push({
        id: "owner-" + job.id,
        lat: job.lat,
        lng: job.lng,
        label: `Owner – ${job.problem}`,
        color: "#E8753E",
      });
    }
    if (mechanicLocation?.lat && mechanicLocation?.lng) {
      markers.push({
        id: "me",
        lat: mechanicLocation.lat,
        lng: mechanicLocation.lng,
        label: "Me",
        color: "#42C98A",
      });
    }
    return markers;
  }

  // Define the dropdown items for the Topbar
  const topbarItems = [
    { label: "My Profile", icon: <User size={18} />, page: "My Profile" },
    { label: "My Skills", icon: <Wrench size={18} />, page: "My Skills" },
    { label: "My Jobs", icon: <BriefcaseBusiness size={18} />, page: "My Jobs" },
    { label: "Availability", icon: <Clock size={18} />, page: "Availability" }
  ];

  return (
    <div className="mechanic-dashboard">
      <MechanicSidebar
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={handleLogout}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <main className="mechanic-main">
        <div className="mechanic-topbar">
          {/* LEFT: Hamburger + Title */}
          <div className="topbar-left-group">
            <button 
              className="mechanic-mobile-toggle" 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <div>
              <h1>{activePage}</h1>
              <p>Welcome to your AutoConnect mechanic portal.</p>
            </div>
          </div>
          
          {/* RIGHT: Profile */}
          <div className="topbar-right-group">
            <TopbarProfile 
              userName="My Account" 
              userRole="Individual Mechanic" 
              menuItems={topbarItems}
              onNavigate={setActivePage} 
            />
          </div>
        </div>

        {/* Verification Banner */}
        {user && <VerificationBanner uid={user.uid} collectionName="mechanics" />}

        {/* ================= OVERVIEW ================= */}
        {activePage === "Overview" && (
          <>
            <div className="mechanic-stats">
              <div className="mechanic-stat-card">
                <p>Incoming Requests</p>
                <h2>{nearbyRequests.length}</h2>
              </div>
              <div className="mechanic-stat-card">
                <p>Ongoing Jobs</p>
                <h2>
                  {myActiveJobs.filter((j) => j.status === "in-progress").length}
                </h2>
              </div>
              <div className="mechanic-stat-card">
                <p>Completed Jobs</p>
                <h2>
                  {myActiveJobs.filter((j) => j.status === "completed").length}
                </h2>
              </div>
            </div>

            {/* ==== Incoming Requests ==== */}
            <div className="mechanic-content-card mechanic-content-card--mb">
              <h2 className="mechanic-card-title">
                <LifeBuoy size={18} /> Incoming Requests
              </h2>
              <p className="mechanic-empty-message mechanic-empty-message--tight">
                Pending roadside assistance requests. Accept one to help the owner.
              </p>

              {nearbyRequests.length === 0 ? (
                <p className="mechanic-empty-message">
                  No incoming requests right now.
                </p>
              ) : (
                <div className="mechanic-request-list">
                  {nearbyRequests.map((r) => (
                    <div className="mechanic-request-row" key={r.id}>
                      <div className="mechanic-request-info">
                        <strong>{r.problem}</strong>
                        <p className="mechanic-request-line">
                          <MapPin size={12} /> {r.location}
                        </p>
                        <p className="mechanic-request-line">
                          Urgency: {r.urgency} · {r.ownerName || "Owner"}
                        </p>
                      </div>
                      <div className="mechanic-request-actions">
                        <button
                          onClick={() => acceptRequest(r)}
                          className="mechanic-accept-btn"
                        >
                          <CheckCircle size={15} /> Accept
                        </button>
                        <button
                          onClick={() => rejectRequest(r)}
                          className="mechanic-reject-btn"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ==== Ongoing Jobs (in-progress only) ==== */}
            <div className="mechanic-content-card">
              <h2 className="mechanic-card-title">
                <Navigation size={18} /> Ongoing Jobs
              </h2>
              <p className="mechanic-empty-message mechanic-empty-message--tight">
                Jobs you have started. Only in-progress jobs are shown here.
              </p>

              {myActiveJobs.filter((j) => j.status === "in-progress").length === 0 ? (
                <p className="mechanic-empty-message">
                  No ongoing jobs. Start a job from "My Jobs" to see it here.
                </p>
              ) : (
                <div className="mechanic-jobs-list">
                  {myActiveJobs
                    .filter((j) => j.status === "in-progress")
                    .map((job) => {
                      const dist = distanceKm(mechanicLocation, {
                        lat: job.lat,
                        lng: job.lng,
                      });
                      return (
                        <div className="mechanic-job-card" key={job.id}>
                          <div className="mechanic-job-head">
                            <div>
                              <strong>{job.problem}</strong>
                              <span
                                className={`mechanic-job-status ${job.status}`}
                              >
                                {job.status}
                              </span>
                            </div>
                            {dist && (
                              <span className="mechanic-job-distance">
                                <MapPin size={12} /> {dist} km away
                              </span>
                            )}
                          </div>

                          <p className="mechanic-job-line">
                            <MapPin size={13} /> {job.location}
                          </p>

                          <p className="mechanic-job-line">
                            Urgency: {job.urgency} · {job.ownerName || "Owner"}
                          </p>

                          {job.phone && (
                            <p className="mechanic-job-line">
                              Phone:{" "}
                              <a
                                href={`tel:${job.phone}`}
                                className="mechanic-job-phone"
                              >
                                {job.phone}
                              </a>
                            </p>
                          )}

                          {job.lat && job.lng && (
                            <button
                              className="mechanic-complete-btn mechanic-complete-btn--full"
                              onClick={() =>
                                window.open(
                                  `https://www.google.com/maps/dir/?api=1&destination=${job.lat},${job.lng}`,
                                  "_blank"
                                )
                              }
                            >
                              <Navigation size={16} />
                              Navigate to Customer
                            </button>
                          )}

                          <div className="mechanic-job-actions">
                            <button
                              onClick={toggleShare}
                              className={`mechanic-share-btn ${
                                sharing ? "on" : ""
                              }`}
                            >
                              {sharing ? (
                                <>
                                  <Radio size={14} /> Stop Sharing
                                </>
                              ) : (
                                <>
                                  <Power size={14} /> Share Live Location
                                </>
                              )}
                            </button>

                            <button
                              onClick={() => completeRequest(job)}
                              className="mechanic-complete-btn"
                            >
                              <CheckCircle size={14} /> Mark Completed
                            </button>
                          </div>

                          <div className="mechanic-map-wrap">
                            <MapView
                              markers={buildTrackMarkers(job)}
                              height={260}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================= SIMPLE PAGES ================= */}
        {activePage === "My Profile" && <MechanicProfile />}
        {activePage === "My Skills" && <MechanicSkills />}
        {activePage === "Availability" && <MechanicAvailability />}

        {/* ================= SERVICE REQUESTS ================= */}
        {activePage === "Service Requests" && (
          <div className="mechanic-content-card">
            <h2>Service Requests</h2>
            <p className="mechanic-empty-message">
              Manage your new requests and view your request history.
            </p>

            <div className="request-tabs">
              <button
                className={requestTab === "new" ? "active" : ""}
                onClick={() => setRequestTab("new")}
              >
                New Requests
              </button>
              <button
                className={requestTab === "history" ? "active" : ""}
                onClick={() => setRequestTab("history")}
              >
                Request History
              </button>
            </div>

            {/* ---- NEW REQUESTS ---- */}
            {requestTab === "new" && (
              <div className="mechanic-jobs-list">
                {nearbyRequests.length === 0 ? (
                  <p className="mechanic-empty-message">
                    No new requests right now.
                  </p>
                ) : (
                  nearbyRequests.map((r) => (
                    <div className="mechanic-job-card" key={r.id}>
                      <strong>{r.problem}</strong>
                      <p className="mechanic-job-line">
                        Owner: {r.ownerName || "Owner"}
                      </p>
                      <p className="mechanic-job-line">
                        Location: {r.location}
                      </p>
                      <p className="mechanic-job-line">Urgency: {r.urgency}</p>

                      <div className="mechanic-request-actions mechanic-request-actions--inline">
                        <button
                          className="mechanic-complete-btn"
                          onClick={() => acceptRequest(r)}
                        >
                          Accept Request
                        </button>
                        <button
                          onClick={() => rejectRequest(r)}
                          className="mechanic-reject-btn"
                        >
                          Reject Request
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* ---- HISTORY ---- */}
            {requestTab === "history" && (
              <div className="mechanic-jobs-list">
                <div className="request-filters">
                  <button
                    className={historyFilter === "all" ? "active" : ""}
                    onClick={() => setHistoryFilter("all")}
                  >
                    All
                  </button>
                  <button
                    className={historyFilter === "accepted" ? "active" : ""}
                    onClick={() => setHistoryFilter("accepted")}
                  >
                    Accepted
                  </button>
                  <button
                    className={historyFilter === "completed" ? "active" : ""}
                    onClick={() => setHistoryFilter("completed")}
                  >
                    Completed
                  </button>
                  <button
                    className={historyFilter === "rejected" ? "active" : ""}
                    onClick={() => setHistoryFilter("rejected")}
                  >
                    Rejected
                  </button>
                </div>

                {(historyFilter === "all" || historyFilter === "accepted") && (
                  <>
                    <h3 className="mechanic-history-title">Accepted Requests</h3>
                    {myActiveJobs.filter(
                      (j) =>
                        j.status === "accepted" || j.status === "in-progress"
                    ).length === 0 ? (
                      <p className="mechanic-empty-message">
                        No accepted requests.
                      </p>
                    ) : (
                      myActiveJobs
                        .filter(
                          (j) =>
                            j.status === "accepted" || j.status === "in-progress"
                        )
                        .map((job) => (
                          <div className="mechanic-job-card" key={job.id}>
                            <strong>{job.problem}</strong>
                            <p className="mechanic-job-line">
                              Owner: {job.ownerName || "Owner"}
                            </p>
                            <span
                              className={`mechanic-job-status ${job.status}`}
                            >
                              {job.status}
                            </span>
                          </div>
                        ))
                    )}
                  </>
                )}

                {(historyFilter === "all" || historyFilter === "completed") && (
                  <>
                    <h3 className="mechanic-history-title">Completed Requests</h3>
                    {myActiveJobs.filter((j) => j.status === "completed")
                      .length === 0 ? (
                      <p className="mechanic-empty-message">
                        No completed requests.
                      </p>
                    ) : (
                      myActiveJobs
                        .filter((j) => j.status === "completed")
                        .map((job) => (
                          <div className="mechanic-job-card" key={job.id}>
                            <strong>{job.problem}</strong>
                            <p className="mechanic-job-line">
                              Owner: {job.ownerName || "Owner"}
                            </p>
                            <span className="mechanic-job-status completed">
                              Completed
                            </span>
                          </div>
                        ))
                    )}
                  </>
                )}

                {(historyFilter === "all" || historyFilter === "rejected") && (
                  <>
                    <h3 className="mechanic-history-title">Rejected Requests</h3>
                    {rejectedRequests.length === 0 ? (
                      <p className="mechanic-empty-message">
                        No rejected requests.
                      </p>
                    ) : (
                      rejectedRequests.map((job) => (
                        <div className="mechanic-job-card" key={job.id}>
                          <strong>{job.problem}</strong>
                          <p className="mechanic-job-line">
                            Owner: {job.ownerName || "Owner"}
                          </p>
                          <span className="mechanic-job-status rejected">
                            Rejected
                          </span>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= MY JOBS ================= */}
        {activePage === "My Jobs" && (
          <div className="mechanic-content-card">
            <h2>My Jobs</h2>
            <p className="mechanic-empty-message">
              View and manage your accepted repair jobs.
            </p>

            <div className="mechanic-jobs-list">
              {myActiveJobs.filter(
                (job) =>
                  job.status === "accepted" || job.status === "in-progress"
              ).length === 0 ? (
                <p className="mechanic-empty-message">
                  No active jobs available.
                </p>
              ) : (
                myActiveJobs
                  .filter(
                    (job) =>
                      job.status === "accepted" || job.status === "in-progress"
                  )
                  .map((job) => (
                    <div className="mechanic-job-card" key={job.id}>
                      <strong>{job.problem}</strong>
                      <p className="mechanic-job-line">
                        Owner: {job.ownerName || "Owner"}
                      </p>
                      <p className="mechanic-job-line">
                        Customer Phone: {job.phone || "Not provided"}
                      </p>
                      <p className="mechanic-job-line">
                        Location: {job.location}
                      </p>

                      <span className={`mechanic-job-status ${job.status}`}>
                        {job.status}
                      </span>

                      {job.status === "accepted" && (
                        <button
                          className="mechanic-complete-btn"
                          onClick={() => startJob(job)}
                        >
                          Start Job
                        </button>
                      )}

                      {job.status === "in-progress" && (
                        <button
                          className="mechanic-complete-btn"
                          onClick={() => completeRequest(job)}
                        >
                          Mark as Completed
                        </button>
                      )}
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* ================= COMPLETED JOBS ================= */}
        {activePage === "Completed Jobs" && (
          <div className="mechanic-content-card">
            <h2>Completed Jobs</h2>
            <div className="mechanic-jobs-list">
              {myActiveJobs.filter((j) => j.status === "completed").length ===
              0 ? (
                <p className="mechanic-empty-message">No completed jobs yet.</p>
              ) : (
                myActiveJobs
                  .filter((j) => j.status === "completed")
                  .map((job) => (
                    <div className="mechanic-job-card" key={job.id}>
                      <strong>{job.problem}</strong>
                      <p className="mechanic-job-line">
                        Owner: {job.ownerName || "Owner"}
                      </p>
                      <p className="mechanic-job-line">
                        Location: {job.location}
                      </p>
                      <span className="mechanic-job-status completed">
                        Completed
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}

        {/* ================= EARNINGS ================= */}
        {activePage === "Earnings" && (
          <div className="mechanic-content-card">
            <h2>Earnings</h2>
            <p className="mechanic-empty-message">
              Completed jobs:{" "}
              {myActiveJobs.filter((j) => j.status === "completed").length}
            </p>
            <p className="mechanic-empty-message">
              (Payment calculation will be added once pricing is stored on
              requests.)
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

export default MechanicDashboard;