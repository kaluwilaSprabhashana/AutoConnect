import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import {
  Search,
  MessageSquareWarning,
  Clock,
  CheckCircle,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { db } from "../../firebase/config";
import "./AdminModules.css";

function ManageComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [responseText, setResponseText] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newForm, setNewForm] = useState({
    userName: "",
    userEmail: "",
    subject: "",
    category: "Service Quality",
    targetName: "",
    priority: "medium",
    description: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "complaints"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
          );
        setComplaints(list);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Unable to load complaints.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchStatus = statusFilter === "all" || (c.status || "open") === statusFilter;
      const matchTerm =
        !term ||
        [c.subject, c.userName, c.userEmail, c.targetName, c.description].some((v) =>
          String(v || "").toLowerCase().includes(term)
        );
      return matchStatus && matchTerm;
    });
  }, [complaints, search, statusFilter]);

  const selected = complaints.find((c) => c.id === selectedId) || null;

  useEffect(() => {
    setMessage("");
    setError("");
    setResponseText(selected?.adminResponse || "");
  }, [selectedId]);

  const handleUpdateStatus = async (status) => {
    if (!selected) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await updateDoc(doc(db, "complaints", selected.id), {
        status,
        adminResponse: responseText.trim(),
        updatedAt: serverTimestamp(),
      });
      setMessage(`Complaint updated to ${status.toUpperCase()}.`);
    } catch (err) {
      console.error(err);
      setError("Failed to update complaint.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await addDoc(collection(db, "complaints"), {
        ...newForm,
        status: "open",
        adminResponse: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setShowCreate(false);
      setNewForm({
        userName: "",
        userEmail: "",
        subject: "",
        category: "Service Quality",
        targetName: "",
        priority: "medium",
        description: "",
      });
      setMessage("Complaint logged successfully.");
    } catch (err) {
      console.error(err);
      setError("Failed to create complaint.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected || !window.confirm("Delete this complaint permanently?")) return;
    try {
      await deleteDoc(doc(db, "complaints", selected.id));
      setSelectedId("");
      setMessage("Complaint deleted.");
    } catch (err) {
      console.error(err);
      setError("Failed to delete complaint.");
    }
  };

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Complaints</h1>
          <p>Investigate user issues, record administrative responses, and resolve disputes.</p>
        </div>
        <div className="adm-header-actions">
          <button type="button" className="adm-btn adm-btn-gold" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Log Complaint
          </button>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Total Complaints</span><MessageSquareWarning size={17} /></div>
          <strong>{complaints.length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Open</span><Clock size={17} /></div>
          <strong>{complaints.filter((c) => (c.status || "open") === "open").length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>In Review</span><Clock size={17} /></div>
          <strong>{complaints.filter((c) => c.status === "in-review").length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Resolved</span><CheckCircle size={17} /></div>
          <strong>{complaints.filter((c) => c.status === "resolved").length}</strong>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-search">
          <Search size={16} />
          <input
            placeholder="Search subject, reporter, provider, or details..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="adm-tabs">
          {["all", "open", "in-review", "resolved", "dismissed"].map((st) => (
            <button
              key={st}
              type="button"
              className={`adm-tab ${statusFilter === st ? "active" : ""}`}
              onClick={() => setStatusFilter(st)}
            >
              {st.replace("-", " ").toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {message && <div className="adm-alert adm-alert-success">{message}</div>}
      {error && <div className="adm-alert adm-alert-error">{error}</div>}

      <div className="adm-split">
        <section className="adm-panel">
          <h2>Cases ({filtered.length})</h2>
          {loading ? (
            <p>Loading complaints...</p>
          ) : filtered.length === 0 ? (
            <p style={{ color: "#91a0ae", fontSize: 13 }}>No complaints found.</p>
          ) : (
            <div className="adm-list">
              {filtered.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`adm-list-item ${selectedId === c.id ? "selected" : ""}`}
                  onClick={() => setSelectedId(c.id)}
                >
                  <div className="adm-list-item-top">
                    <strong>{c.subject || "Untitled Complaint"}</strong>
                    <span className={`adm-badge ${c.status || "open"}`}>{c.status || "open"}</span>
                  </div>
                  <span>{c.userName || "User"} · {c.category || "General"}</span>
                  <div className="adm-list-item-top">
                    <span>Against: {c.targetName || "N/A"}</span>
                    <span className={`adm-badge ${c.priority || "medium"}`}>
                      {c.priority || "medium"}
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
              <MessageSquareWarning size={36} />
              <h3>Select a complaint</h3>
              <p>Choose a case from the left to read the complaint, write a response, and update its resolution status.</p>
            </div>
          ) : (
            <>
              <div className="adm-detail-head">
                <div>
                  <h2>{selected.subject}</h2>
                  <p>
                    Reported by {selected.userName || "Unknown"} ({selected.userEmail || "No email"})
                  </p>
                </div>
                <span className={`adm-badge ${selected.status || "open"}`}>
                  {selected.status || "open"}
                </span>
              </div>

              <div className="adm-info-grid">
                <div className="adm-info-box">
                  <label>Category</label>
                  <strong>{selected.category || "General"}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Reported Party</label>
                  <strong>{selected.targetName || "Not specified"}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Priority</label>
                  <strong>{(selected.priority || "medium").toUpperCase()}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Submitted</label>
                  <strong>{selected.createdAt?.toDate?.().toLocaleString() || "Just now"}</strong>
                </div>
              </div>

              <div className="adm-info-box" style={{ marginBottom: 16 }}>
                <label>Complaint Details</label>
                <strong>{selected.description || "No details provided."}</strong>
              </div>

              <div className="adm-field">
                <label>Admin Response / Resolution Notes</label>
                <textarea
                  rows={4}
                  placeholder="Write your investigation notes or response to the user..."
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                />
              </div>

              <div className="adm-actions">
                <button
                  type="button"
                  className="adm-btn adm-btn-outline"
                  disabled={saving}
                  onClick={() => handleUpdateStatus("in-review")}
                >
                  Mark In Review
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-success"
                  disabled={saving}
                  onClick={() => handleUpdateStatus("resolved")}
                >
                  <Send size={15} /> Save & Resolve
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-outline"
                  disabled={saving}
                  onClick={() => handleUpdateStatus("dismissed")}
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-danger"
                  disabled={saving}
                  onClick={handleDelete}
                >
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      {showCreate && (
        <div className="adm-modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-head">
              <h2>Log New Complaint</h2>
              <button className="adm-icon-close" onClick={() => setShowCreate(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="adm-info-grid">
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <label>Reporter Name</label>
                  <input
                    required
                    value={newForm.userName}
                    onChange={(e) => setNewForm({ ...newForm, userName: e.target.value })}
                  />
                </div>
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <label>Reporter Email</label>
                  <input
                    type="email"
                    required
                    value={newForm.userEmail}
                    onChange={(e) => setNewForm({ ...newForm, userEmail: e.target.value })}
                  />
                </div>
              </div>
              <div className="adm-field" style={{ marginTop: 12 }}>
                <label>Subject</label>
                <input
                  required
                  value={newForm.subject}
                  onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })}
                />
              </div>
              <div className="adm-info-grid">
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <label>Category</label>
                  <select
                    value={newForm.category}
                    onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                  >
                    <option>Service Quality</option>
                    <option>Billing / Pricing</option>
                    <option>Late Arrival</option>
                    <option>Unprofessional Conduct</option>
                    <option>App / Technical Issue</option>
                  </select>
                </div>
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <label>Priority</label>
                  <select
                    value={newForm.priority}
                    onChange={(e) => setNewForm({ ...newForm, priority: e.target.value })}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="adm-field" style={{ marginTop: 12 }}>
                <label>Reported Mechanic / Station</label>
                <input
                  value={newForm.targetName}
                  onChange={(e) => setNewForm({ ...newForm, targetName: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>Description</label>
                <textarea
                  rows={3}
                  required
                  value={newForm.description}
                  onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                />
              </div>
              <div className="adm-actions">
                <button type="submit" className="adm-btn adm-btn-gold" disabled={saving}>
                  Save Complaint
                </button>
                <button type="button" className="adm-btn adm-btn-outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageComplaints;