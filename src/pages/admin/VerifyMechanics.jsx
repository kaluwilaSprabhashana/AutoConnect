import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Search,
  Wrench,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { auth, db } from "../../firebase/config";
import "./AdminModules.css";

function formatLocation(loc) {
  if (!loc) return "Not provided";
  if (typeof loc === "string") return loc;
  if (typeof loc === "object") {
    if (loc.label) return loc.label;
    if (loc.lat && loc.lng) return `${Number(loc.lat).toFixed(5)}, ${Number(loc.lng).toFixed(5)}`;
  }
  return "Not provided";
}

function VerifyMechanics() {
  const [userDocs, setUserDocs] = useState([]);
  const [mechanicDocs, setMechanicDocs] = useState({});
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const q = query(collection(db, "users"), where("role", "==", "mechanic"));
    const unsubUsers = onSnapshot(
      q,
      (snap) => {
        setUserDocs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Unable to load mechanics.");
        setLoading(false);
      }
    );

    const unsubProfiles = onSnapshot(collection(db, "mechanics"), (snap) => {
      const map = {};
      snap.docs.forEach((d) => {
        map[d.id] = d.data();
      });
      setMechanicDocs(map);
    });

    return () => {
      unsubUsers();
      unsubProfiles();
    };
  }, []);

  const mechanics = useMemo(() => {
    return userDocs.map((u) => {
      const prof = mechanicDocs[u.id] || {};
      return {
        id: u.id,
        name: prof.fullName || u.name || "Unnamed Mechanic",
        email: u.email || "No email",
        phone: prof.phone || u.phone || "Not set",
        experience: prof.experience ?? "Not set",
        location: formatLocation(prof.location || u.location),
        description: prof.description || "No description provided.",
        skills: Array.isArray(prof.skills) ? prof.skills : [],
        availability: prof.availability || null,
        verificationStatus: prof.verificationStatus || u.verificationStatus || "pending",
        rejectionReason: prof.rejectionReason || u.rejectionReason || "",
        accountStatus: u.accountStatus || "active",
        profileCompleted: Boolean(mechanicDocs[u.id]?.fullName),
      };
    });
  }, [userDocs, mechanicDocs]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return mechanics.filter((m) => {
      const matchesStatus = statusFilter === "all" || m.verificationStatus === statusFilter;
      const matchesTerm =
        !term ||
        [m.name, m.email, m.phone, m.location, ...m.skills].some((v) =>
          String(v || "").toLowerCase().includes(term)
        );
      return matchesStatus && matchesTerm;
    });
  }, [mechanics, search, statusFilter]);

  const selected = mechanics.find((m) => m.id === selectedId) || null;

  useEffect(() => {
    setMessage("");
    setError("");
    setRejectionReason(selected?.rejectionReason || "");
  }, [selectedId]);

  const updateVerification = async (newStatus) => {
    if (!selected) return;
    if (newStatus === "rejected" && !rejectionReason.trim()) {
      setError("Please enter a rejection reason before rejecting.");
      return;
    }

    setUpdating(true);
    setError("");
    setMessage("");

    const payload = {
      verificationStatus: newStatus,
      rejectionReason: newStatus === "rejected" ? rejectionReason.trim() : "",
      verifiedBy: auth.currentUser?.uid || null,
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await Promise.all([
        setDoc(doc(db, "mechanics", selected.id), payload, { merge: true }),
        setDoc(doc(db, "users", selected.id), payload, { merge: true }),
      ]);
      setMessage(`Mechanic marked as ${newStatus.toUpperCase()}.`);
    } catch (err) {
      console.error(err);
      setError("Failed to update verification status. Check Firestore rules.");
    } finally {
      setUpdating(false);
    }
  };

  const counts = {
    total: mechanics.length,
    pending: mechanics.filter((m) => m.verificationStatus === "pending").length,
    verified: mechanics.filter((m) => m.verificationStatus === "verified").length,
    rejected: mechanics.filter((m) => m.verificationStatus === "rejected").length,
  };

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Verify Mechanics</h1>
          <p>Review individual mechanic profiles, skills, and approve them for roadside dispatch.</p>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Total Mechanics</span><Wrench size={17} /></div>
          <strong>{counts.total}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Pending Review</span><Clock size={17} /></div>
          <strong>{counts.pending}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Verified</span><CheckCircle size={17} /></div>
          <strong>{counts.verified}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Rejected</span><XCircle size={17} /></div>
          <strong>{counts.rejected}</strong>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-search">
          <Search size={16} />
          <input
            placeholder="Search mechanic by name, email, skill, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="adm-tabs">
          {["all", "pending", "verified", "rejected"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`adm-tab ${statusFilter === tab ? "active" : ""}`}
              onClick={() => setStatusFilter(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {message && <div className="adm-alert adm-alert-success">{message}</div>}
      {error && <div className="adm-alert adm-alert-error">{error}</div>}

      <div className="adm-split">
        <section className="adm-panel">
          <h2>Mechanics ({filtered.length})</h2>
          {loading ? (
            <p>Loading mechanics...</p>
          ) : filtered.length === 0 ? (
            <p style={{ color: "#91a0ae", fontSize: 13 }}>No mechanics match this filter.</p>
          ) : (
            <div className="adm-list">
              {filtered.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`adm-list-item ${selectedId === m.id ? "selected" : ""}`}
                  onClick={() => setSelectedId(m.id)}
                >
                  <div className="adm-list-item-top">
                    <strong>{m.name}</strong>
                    <span className={`adm-badge ${m.verificationStatus}`}>
                      {m.verificationStatus}
                    </span>
                  </div>
                  <span>{m.email}</span>
                  <span>{m.skills.length} skills · {m.location}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="adm-panel">
          {!selected ? (
            <div className="adm-empty-state" style={{ border: "none", background: "transparent" }}>
              <ShieldCheck size={36} />
              <h3>Select a mechanic to inspect</h3>
              <p>Choose an applicant from the list to view their profile, skills, schedule, and verify their account.</p>
            </div>
          ) : (
            <>
              <div className="adm-detail-head">
                <div>
                  <h2>{selected.name}</h2>
                  <p>{selected.email}</p>
                </div>
                <span className={`adm-badge ${selected.verificationStatus}`}>
                  {selected.verificationStatus}
                </span>
              </div>

              <div className="adm-info-grid">
                <div className="adm-info-box">
                  <label>Phone</label>
                  <strong>{selected.phone}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Experience</label>
                  <strong>
                    {selected.experience !== "Not set" ? `${selected.experience} years` : "Not set"}
                  </strong>
                </div>
                <div className="adm-info-box">
                  <label>Service Location</label>
                  <strong>{selected.location}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Profile Status</label>
                  <strong>{selected.profileCompleted ? "Completed" : "Incomplete Profile"}</strong>
                </div>
              </div>

              <h3>Professional Description</h3>
              <div className="adm-info-box" style={{ marginBottom: 14 }}>
                <strong>{selected.description}</strong>
              </div>

              <h3>Registered Skills</h3>
              {selected.skills.length === 0 ? (
                <p style={{ color: "#91a0ae", fontSize: 13 }}>No skills added yet.</p>
              ) : (
                <div className="adm-chips">
                  {selected.skills.map((skill) => (
                    <span className="adm-chip" key={skill}>{skill}</span>
                  ))}
                </div>
              )}

              <h3>Availability</h3>
              <div className="adm-info-box" style={{ marginBottom: 16 }}>
                {selected.availability ? (
                  <strong>
                    {selected.availability.isAvailable ? "Online" : "Offline"} ·{" "}
                    {(selected.availability.workingDays || []).join(", ") || "No days set"} ·{" "}
                    {selected.availability.startTime || "08:00"} – {selected.availability.endTime || "17:00"}
                  </strong>
                ) : (
                  <strong>Not configured yet</strong>
                )}
              </div>

              <div className="adm-field">
                <label>Rejection Reason (required only if rejecting)</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Please complete your mechanic profile and add valid contact details."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />
              </div>

              <div className="adm-actions">
                <button
                  type="button"
                  className="adm-btn adm-btn-success"
                  disabled={updating || selected.verificationStatus === "verified"}
                  onClick={() => updateVerification("verified")}
                >
                  <CheckCircle size={16} /> Approve Mechanic
                </button>

                <button
                  type="button"
                  className="adm-btn adm-btn-danger"
                  disabled={updating}
                  onClick={() => updateVerification("rejected")}
                >
                  <XCircle size={16} /> Reject Application
                </button>

                {selected.verificationStatus !== "pending" && (
                  <button
                    type="button"
                    className="adm-btn adm-btn-outline"
                    disabled={updating}
                    onClick={() => updateVerification("pending")}
                  >
                    <RefreshCw size={15} /> Reset to Pending
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default VerifyMechanics;