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
  Building2,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { auth, db } from "../../firebase/config";
import "./AdminModules.css";

function VerifyCompanies() {
  const [userDocs, setUserDocs] = useState([]);
  const [stationDocs, setStationDocs] = useState({});
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const q = query(collection(db, "users"), where("role", "in", ["company", "station"]));
    const unsubUsers = onSnapshot(
      q,
      (snap) => {
        setUserDocs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Unable to load companies.");
        setLoading(false);
      }
    );

    const unsubStations = onSnapshot(collection(db, "serviceStations"), (snap) => {
      const map = {};
      snap.docs.forEach((d) => {
        map[d.id] = d.data();
      });
      setStationDocs(map);
    });

    return () => {
      unsubUsers();
      unsubStations();
    };
  }, []);

  const companies = useMemo(() => {
    return userDocs.map((u) => {
      const st = stationDocs[u.id] || {};
      return {
        id: u.id,
        companyName: st.companyName || u.name || "Unnamed Company",
        contactPerson: st.contactPerson || u.name || "Not set",
        email: u.email || "No email",
        phone: st.phone || u.phone || "Not set",
        address: st.address || u.location || "Not set",
        description: st.description || "No company description provided.",
        services: Array.isArray(st.services) ? st.services : [],
        availability: st.availability || null,
        verificationStatus: st.verificationStatus || u.verificationStatus || "pending",
        rejectionReason: st.rejectionReason || u.rejectionReason || "",
        profileCompleted: Boolean(stationDocs[u.id]?.companyName),
      };
    });
  }, [userDocs, stationDocs]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return companies.filter((c) => {
      const matchesStatus = statusFilter === "all" || c.verificationStatus === statusFilter;
      const matchesTerm =
        !term ||
        [c.companyName, c.contactPerson, c.email, c.phone, c.address].some((v) =>
          String(v || "").toLowerCase().includes(term)
        );
      return matchesStatus && matchesTerm;
    });
  }, [companies, search, statusFilter]);

  const selected = companies.find((c) => c.id === selectedId) || null;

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
        setDoc(doc(db, "serviceStations", selected.id), payload, { merge: true }),
        setDoc(doc(db, "users", selected.id), payload, { merge: true }),
      ]);
      setMessage(`Service company marked as ${newStatus.toUpperCase()}.`);
    } catch (err) {
      console.error(err);
      setError("Failed to update company verification status.");
    } finally {
      setUpdating(false);
    }
  };

  const counts = {
    total: companies.length,
    pending: companies.filter((c) => c.verificationStatus === "pending").length,
    verified: companies.filter((c) => c.verificationStatus === "verified").length,
    rejected: companies.filter((c) => c.verificationStatus === "rejected").length,
  };

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Verify Companies</h1>
          <p>Review service station details, offered services, and approve partner companies.</p>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Total Companies</span><Building2 size={17} /></div>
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
            placeholder="Search company name, contact person, email, or address..."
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
          <h2>Service Companies ({filtered.length})</h2>
          {loading ? (
            <p>Loading companies...</p>
          ) : filtered.length === 0 ? (
            <p style={{ color: "#91a0ae", fontSize: 13 }}>No companies found.</p>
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
                    <strong>{c.companyName}</strong>
                    <span className={`adm-badge ${c.verificationStatus}`}>
                      {c.verificationStatus}
                    </span>
                  </div>
                  <span>{c.email}</span>
                  <span>{c.services.length} services · {c.address}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="adm-panel">
          {!selected ? (
            <div className="adm-empty-state" style={{ border: "none", background: "transparent" }}>
              <ShieldCheck size={36} />
              <h3>Select a company to verify</h3>
              <p>Inspect station contact information, address, operating hours, and service offerings before approving.</p>
            </div>
          ) : (
            <>
              <div className="adm-detail-head">
                <div>
                  <h2>{selected.companyName}</h2>
                  <p>{selected.email}</p>
                </div>
                <span className={`adm-badge ${selected.verificationStatus}`}>
                  {selected.verificationStatus}
                </span>
              </div>

              <div className="adm-info-grid">
                <div className="adm-info-box">
                  <label>Contact Person</label>
                  <strong>{selected.contactPerson}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Phone</label>
                  <strong>{selected.phone}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Address</label>
                  <strong>{selected.address}</strong>
                </div>
                <div className="adm-info-box">
                  <label>Profile Setup</label>
                  <strong>{selected.profileCompleted ? "Completed" : "Incomplete"}</strong>
                </div>
              </div>

              <h3>About Company</h3>
              <div className="adm-info-box" style={{ marginBottom: 14 }}>
                <strong>{selected.description}</strong>
              </div>

              <h3>Operating Hours</h3>
              <div className="adm-info-box" style={{ marginBottom: 14 }}>
                {selected.availability ? (
                  <strong>
                    {selected.availability.isAvailable ? "Open" : "Closed"} ·{" "}
                    {(selected.availability.workingDays || []).join(", ") || "No days set"} ·{" "}
                    {selected.availability.startTime || "08:00"} – {selected.availability.endTime || "17:00"}
                  </strong>
                ) : (
                  <strong>Not configured yet</strong>
                )}
              </div>

              <h3>Listed Services ({selected.services.length})</h3>
              {selected.services.length === 0 ? (
                <p style={{ color: "#91a0ae", fontSize: 13 }}>No services listed yet.</p>
              ) : (
                <div className="adm-chips">
                  {selected.services.map((s) => (
                    <span className="adm-chip" key={s.id}>
                      {s.title} — Rs. {Number(s.price || 0).toLocaleString()}
                    </span>
                  ))}
                </div>
              )}

              <div className="adm-field">
                <label>Rejection Reason (required only if rejecting)</label>
                <textarea
                  rows={2}
                  placeholder="e.g., Incomplete station address or invalid business phone number."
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
                  <CheckCircle size={16} /> Approve Company
                </button>

                <button
                  type="button"
                  className="adm-btn adm-btn-danger"
                  disabled={updating}
                  onClick={() => updateVerification("rejected")}
                >
                  <XCircle size={16} /> Reject Company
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

export default VerifyCompanies;