import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Search,
  LifeBuoy,
  AlertTriangle,
  Clock,
  CheckCircle,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { db } from "../../firebase/config";
import "./AdminModules.css";

function EmergencyRequests() {
  const [requests, setRequests] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [urgencyFilter, setUrgencyFilter] = useState("all");
  const [assignMechanicId, setAssignMechanicId] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubReq = onSnapshot(
      collection(db, "emergencyRequests"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
          );
        setRequests(list);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Unable to load emergency requests.");
        setLoading(false);
      }
    );

    const unsubMech = onSnapshot(collection(db, "mechanics"), (snap) => {
      setMechanics(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubReq();
      unsubMech();
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return requests.filter((r) => {
      const status = (r.status || "pending").toLowerCase();
      const urgency = (r.urgency || "medium").toLowerCase();
      const matchStatus = statusFilter === "all" || status === statusFilter;
      const matchUrgency = urgencyFilter === "all" || urgency === urgencyFilter;
      const matchTerm =
        !term ||
        [r.problem, r.ownerName, r.location, r.phone, r.vehicle, r.mechanicName, r.stationName].some(
          (v) => String(v || "").toLowerCase().includes(term)
        );
      return matchStatus && matchUrgency && matchTerm;
    });
  }, [requests, search, statusFilter, urgencyFilter]);

  const selected = requests.find((r) => r.id === selectedId) || null;

  useEffect(() => {
    setMessage("");
    setError("");
    setAssignMechanicId(selected?.mechanicId || "");
  }, [selectedId]);

  const handleStatusChange = async (newStatus) => {
    if (!selected) return;
    setError("");
    setMessage("");
    try {
      const updates = { status: newStatus, updatedAt: serverTimestamp() };
      if (newStatus === "completed") updates.completedAt = serverTimestamp();
      await updateDoc(doc(db, "emergencyRequests", selected.id), updates);
      setMessage(`Emergency request status updated to ${newStatus.toUpperCase()}.`);
    } catch (err) {
      console.error(err);
      setError("Failed to update emergency status.");
    }
  };

  const handleAssignMechanic = async () => {
    if (!selected || !assignMechanicId) return;
    const mech = mechanics.find((m) => m.id === assignMechanicId);
    if (!mech) return;

    setError("");
    setMessage("");
    try {
      await updateDoc(doc(db, "emergencyRequests", selected.id), {
        mechanicId: mech.id,
        mechanicName: mech.fullName || "Assigned Mechanic",
        status: selected.status === "pending" ? "accepted" : selected.status,
        acceptedAt: serverTimestamp(),
      });
      setMessage(`Assigned ${mech.fullName || "mechanic"} to this request.`);
    } catch (err) {
      console.error(err);
      setError("Failed to assign mechanic.");
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (!window.confirm("Delete this emergency request permanently?")) return;
    try {
      await deleteDoc(doc(db, "emergencyRequests", selected.id));
      setSelectedId("");
      setMessage("Emergency request deleted.");
    } catch (err) {
      console.error(err);
      setError("Failed to delete request.");
    }
  };

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Emergency Requests</h1>
          <p>Monitor live roadside assistance calls, assign mechanics, and oversee resolution.</p>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Total Requests</span><LifeBuoy size={17} /></div>
          <strong>{requests.length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Pending</span><Clock size={17} /></div>
          <strong>{requests.filter((r) => (r.status || "pending") === "pending").length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Critical Urgency</span><AlertTriangle size={17} /></div>
          <strong>{requests.filter((r) => r.urgency === "critical" && r.status !== "completed").length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Completed</span><CheckCircle size={17} /></div>
          <strong>{requests.filter((r) => r.status === "completed").length}</strong>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-search">
          <Search size={16} />
          <input
            placeholder="Search problem, owner, vehicle, location, or responder..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select className="adm-select" value={urgencyFilter} onChange={(e) => setUrgencyFilter(e.target.value)}>
          <option value="all">All Urgencies</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
        </select>
      </div>

      {message && <div className="adm-alert adm-alert-success">{message}</div>}
      {error && <div className="adm-alert adm-alert-error">{error}</div>}

      <div className="adm-split">
        <section className="adm-panel">
          <h2>Requests ({filtered.length})</h2>
          {loading ? (
            <p>Loading emergency requests...</p>
          ) : filtered.length === 0 ? (
            <p style={{ color: "#91a0ae", fontSize: 13 }}>No emergency requests found.</p>
          ) : (
            <div className="adm-list">
              {filtered.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`adm-list-item ${selectedId === r.id ? "selected" : ""}`}
                  onClick={() => setSelectedId(r.id)}
                >
                  <div className="adm-list-item-top">
                    <strong>{r.problem || "Emergency"}</strong>
                    <span className={`adm-badge ${r.status || "pending"}`}>
                      {r.status || "pending"}
                    </span>
                  </div>
                  <span>{r.ownerName || "Owner"} · {r.phone || "No phone"}</span>
                  <div className="adm-list-item-top">
                    <span>{r.location || "Unknown"}</span>
                    <span className={`adm-badge ${r.urgency || "medium"}`}>
                      {r.urgency || "medium"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="adm-panel">
          {!selected ? (
            <div className="adm-empty-state" style={{ border: "none", background: "transparent" }}>
              <LifeBuoy size={36} />
              <h3>Select an emergency request</h3>
              <p>Inspect location, customer contact details, dispatch status, or manually assign a mechanic.</p>
            </div>
          ) : (
            <>
              <div className="adm-detail-head">
                <div>
                  <h2>{selected.problem}</h2>
                  <p>
                    Submitted: {selected.createdAt?.toDate?.().toLocaleString() || "Just now"}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <span className={`adm-badge ${selected.urgency || "medium"}`}>
                    {selected.urgency || "medium"}
                  </span>
                  <span className={`adm-badge ${selected.status || "pending"}`}>
                    {selected.status || "pending"}
                  </span>
                </div>
              </div>

              <div className="adm-info-grid">
                <div className="adm-info-box">
                  <label>Vehicle Owner</label>
                  <strong>{selected.ownerName || "Unknown"}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Contact Phone</label>
                  <strong>{selected.phone || "Not provided"}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Vehicle</label>
                  <strong>{selected.vehicle || "Not specified"}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Assigned Responder</label>
                  <strong>
                    {selected.mechanicName || selected.stationName || "Unassigned"}
                  </strong>
                </div>
              </div>

              <div className="adm-info-box" style={{ marginBottom: 14 }}>
                <label>Location</label>
                <strong>{selected.location || "Unknown"}</strong>
                {selected.lat && selected.lng && (
                  <div style={{ marginTop: 8 }}>
                    <a
                      href={`https://www.google.com/maps?q=${selected.lat},${selected.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="adm-btn adm-btn-outline adm-btn-sm"
                    >
                      <ExternalLink size={13} /> Open GPS in Google Maps
                    </a>
                  </div>
                )}
              </div>

              <div className="adm-info-box" style={{ marginBottom: 16 }}>
                <label>Problem Description</label>
                <strong>{selected.description || "No additional description."}</strong>
              </div>

              <h3>Manual Mechanic Assignment</h3>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}>
                <select
                  className="adm-select"
                  style={{ flex: 1 }}
                  value={assignMechanicId}
                  onChange={(e) => setAssignMechanicId(e.target.value)}
                >
                  <option value="">Select a mechanic...</option>
                  {mechanics.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName || m.id} {m.verificationStatus === "verified" ? "(Verified)" : ""}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="adm-btn adm-btn-gold"
                  disabled={!assignMechanicId}
                  onClick={handleAssignMechanic}
                >
                  Assign Mechanic
                </button>
              </div>

              <h3>Update Request Status</h3>
              <div className="adm-actions">
                {["pending", "accepted", "in-progress", "completed", "cancelled"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`adm-btn adm-btn-sm ${
                      selected.status === st ? "adm-btn-gold" : "adm-btn-outline"
                    }`}
                    onClick={() => handleStatusChange(st)}
                  >
                    {st.toUpperCase()}
                  </button>
                ))}
                <button
                  type="button"
                  className="adm-btn adm-btn-danger adm-btn-sm"
                  onClick={handleDelete}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default EmergencyRequests;