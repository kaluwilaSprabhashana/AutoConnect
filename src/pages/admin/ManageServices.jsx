import { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, updateDoc, serverTimestamp } from "firebase/firestore";
import { Search, Wrench, Building2, Edit3, Trash2, X, Save, Tag } from "lucide-react";
import { db } from "../../firebase/config";
import "./AdminModules.css";

const CATEGORIES = [
  "All",
  "Engine Repair",
  "Oil Change",
  "Tyre Services",
  "Battery Services",
  "Vehicle Washing",
  "Full Vehicle Service",
  "Brake Repair",
  "AC Repair",
  "Suspension",
  "Electrical Repair",
];

function ManageServices() {
  const [stations, setStations] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [stationFilter, setStationFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "serviceStations"),
      (snap) => {
        setStations(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Unable to load services.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const allServices = useMemo(() => {
    const rows = [];
    stations.forEach((st) => {
      (st.services || []).forEach((srv) => {
        rows.push({
          ...srv,
          uid: `${st.id}-${srv.id}`,
          stationId: st.id,
          stationName: st.companyName || "Unnamed Station",
          stationAddress: st.address || "No address",
        });
      });
    });
    return rows;
  }, [stations]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allServices.filter((s) => {
      const matchCat = category === "All" || s.category === category;
      const matchStation = stationFilter === "all" || s.stationId === stationFilter;
      const matchTerm =
        !term ||
        [s.title, s.category, s.stationName, s.description].some((v) =>
          String(v || "").toLowerCase().includes(term)
        );
      return matchCat && matchStation && matchTerm;
    });
  }, [allServices, search, category, stationFilter]);

  const handleDelete = async (service) => {
    if (!window.confirm(`Remove "${service.title}" from ${service.stationName}?`)) return;
    setError("");
    setMessage("");

    try {
      const st = stations.find((item) => item.id === service.stationId);
      if (!st) return;
      const updated = (st.services || []).filter((item) => item.id !== service.id);
      await updateDoc(doc(db, "serviceStations", service.stationId), {
        services: updated,
        servicesUpdatedAt: serverTimestamp(),
      });
      setMessage(`Removed "${service.title}" successfully.`);
    } catch (err) {
      console.error(err);
      setError("Failed to delete service.");
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const st = stations.find((item) => item.id === editing.stationId);
      if (!st) return;
      const updated = (st.services || []).map((item) =>
        item.id === editing.id
          ? {
              ...item,
              title: editing.title.trim(),
              category: editing.category,
              price: editing.price,
              duration: editing.duration.trim(),
              description: editing.description.trim(),
            }
          : item
      );
      await updateDoc(doc(db, "serviceStations", editing.stationId), {
        services: updated,
        servicesUpdatedAt: serverTimestamp(),
      });
      setMessage(`Updated "${editing.title}" successfully.`);
      setEditing(null);
    } catch (err) {
      console.error(err);
      setError("Failed to save service changes.");
    } finally {
      setSaving(false);
    }
  };

  const avgPrice = allServices.length
    ? Math.round(allServices.reduce((sum, s) => sum + Number(s.price || 0), 0) / allServices.length)
    : 0;

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Manage Services</h1>
          <p>Oversee, edit, or remove automotive services listed by registered service stations.</p>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Total Services</span><Wrench size={17} /></div>
          <strong>{allServices.length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Active Stations</span><Building2 size={17} /></div>
          <strong>{stations.filter((s) => (s.services || []).length > 0).length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Categories Used</span><Tag size={17} /></div>
          <strong>{new Set(allServices.map((s) => s.category)).size}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Avg. Price</span><Wrench size={17} /></div>
          <strong>Rs. {avgPrice.toLocaleString()}</strong>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-search">
          <Search size={16} />
          <input
            placeholder="Search service title, station, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select className="adm-select" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select
          className="adm-select"
          value={stationFilter}
          onChange={(e) => setStationFilter(e.target.value)}
        >
          <option value="all">All Stations</option>
          {stations.map((st) => (
            <option key={st.id} value={st.id}>
              {st.companyName || "Unnamed Station"}
            </option>
          ))}
        </select>
      </div>

      {message && <div className="adm-alert adm-alert-success">{message}</div>}
      {error && <div className="adm-alert adm-alert-error">{error}</div>}

      {loading ? (
        <p>Loading services...</p>
      ) : filtered.length === 0 ? (
        <div className="adm-empty-state">
          <Wrench size={36} />
          <h3>No services found</h3>
          <p>Try adjusting your search or wait for service stations to publish services.</p>
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Category</th>
                <th>Service Station</th>
                <th>Duration</th>
                <th>Price</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((srv) => (
                <tr key={srv.uid}>
                  <td>
                    <strong>{srv.title}</strong>
                    <div style={{ fontSize: 12, color: "#91a0ae", marginTop: 3 }}>
                      {srv.description || "No description"}
                    </div>
                  </td>
                  <td><span className="adm-chip">{srv.category}</span></td>
                  <td>
                    <div>{srv.stationName}</div>
                    <small style={{ color: "#91a0ae" }}>{srv.stationAddress}</small>
                  </td>
                  <td>{srv.duration || "—"}</td>
                  <td><strong>Rs. {Number(srv.price || 0).toLocaleString()}</strong></td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="adm-btn adm-btn-outline adm-btn-sm"
                        onClick={() => setEditing({ ...srv })}
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => handleDelete(srv)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className="adm-modal-backdrop" onClick={() => setEditing(null)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-head">
              <h2>Edit Service ({editing.stationName})</h2>
              <button className="adm-icon-close" onClick={() => setEditing(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              <div className="adm-field">
                <label>Service Title</label>
                <input
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  required
                />
              </div>

              <div className="adm-field">
                <label>Category</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  {CATEGORIES.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="adm-info-grid">
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <label>Price (Rs.)</label>
                  <input
                    type="number"
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                    required
                  />
                </div>
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <label>Duration</label>
                  <input
                    value={editing.duration}
                    onChange={(e) => setEditing({ ...editing, duration: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="adm-field" style={{ marginTop: 14 }}>
                <label>Description</label>
                <textarea
                  rows={3}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                />
              </div>

              <div className="adm-actions">
                <button type="submit" className="adm-btn adm-btn-gold" disabled={saving}>
                  <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
                </button>
                <button type="button" className="adm-btn adm-btn-outline" onClick={() => setEditing(null)}>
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

export default ManageServices;