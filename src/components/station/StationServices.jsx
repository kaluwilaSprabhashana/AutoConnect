import { useEffect, useState } from "react";
import { db } from "../../firebase/config";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { Wrench, Trash2, Plus } from "lucide-react";
import useCurrentUser from "../../hooks/useCurrentUser";
import "./StationServices.css";

function StationServices() {
  const user = useCurrentUser();
  const ready = user !== undefined;

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New Service form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Engine Repair");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("");

  const categories = ["Engine Repair", "Oil Change", "Tyre Services", "Battery Services", "Vehicle Washing", "Full Vehicle Service", "Brake Repair", "AC Repair", "Suspension", "Electrical Repair"];

  useEffect(() => {
    if (!ready || !user) {
      if (ready) setLoading(false);
      return;
    }
    getDoc(doc(db, "serviceStations", user.uid))
      .then((snap) => {
        if (snap.exists()) setServices(snap.data().services || []);
      })
      .finally(() => setLoading(false));
  }, [ready, user]);

  const addService = () => {
    if (!title || !price || !duration) return alert("Please fill all required fields.");
    const newService = { id: Date.now().toString(), title, category, description, price, duration };
    setServices([...services, newService]);
    setTitle(""); setDescription(""); setPrice(""); setDuration("");
  };

  const removeService = (id) => {
    if (window.confirm("Remove this service?")) {
      setServices(services.filter((s) => s.id !== id));
    }
  };

  const saveServices = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "serviceStations", user.uid), {
        services: services,
        servicesUpdatedAt: serverTimestamp(),
      }, { merge: true });
      alert("Services saved! Owners can now see them.");
    } catch (err) {
      alert("Failed to save services.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading services...</p>;

  return (
    <div className="station-services">
      <div className="services-heading">
        <h2>Our Services</h2>
        <p>Manage the services your station offers to vehicle owners.</p>
      </div>

      <div className="services-card">
        <h3><Plus size={16} /> Add New Service</h3>
        
        <div className="service-form-grid">
          <input placeholder="Service Title (e.g. Full Wash)" value={title} onChange={e => setTitle(e.target.value)} />
          <select value={category} onChange={e => setCategory(e.target.value)}>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="Price (Rs.)" type="number" value={price} onChange={e => setPrice(e.target.value)} />
          <input placeholder="Duration (e.g. 2 hours)" value={duration} onChange={e => setDuration(e.target.value)} />
          <textarea placeholder="Short description..." value={description} onChange={e => setDescription(e.target.value)} className="full-width" rows="2" />
        </div>
        <button className="add-service-btn" onClick={addService}>Add to List</button>

        <h3 style={{ marginTop: 30 }}><Wrench size={16} /> Active Services</h3>
        
        <div className="services-list">
          {services.length === 0 ? (
            <p className="empty-text">No services added yet.</p>
          ) : (
            services.map((s) => (
              <div className="service-item-card" key={s.id}>
                <div className="service-info">
                  <span className="service-tag">{s.category}</span>
                  <h4>{s.title}</h4>
                  <p>{s.description}</p>
                  <div className="service-meta">
                    <span>Rs. {s.price}</span> • <span>{s.duration}</span>
                  </div>
                </div>
                <button className="delete-btn" onClick={() => removeService(s.id)}><Trash2 size={18} /></button>
              </div>
            ))
          )}
        </div>

        <button className="save-services-btn" onClick={saveServices} disabled={saving}>
          {saving ? "Saving..." : "Save All Services"}
        </button>
      </div>
    </div>
  );
}

export default StationServices;