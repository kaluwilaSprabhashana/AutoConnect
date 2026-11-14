import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CarFront, Plus, Eye, Pencil, Trash2 } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { ownerNavigation } from "../components/vehicle/vehicleNav";
import "../components/vehicle/vehicle.css";
import useCurrentUser from "../hooks/useCurrentUser";
import { getMyVehicles, deleteVehicle } from "../services/vehicleService";

function VehicleCard({ vehicle, onDelete }) {
  return (
    <article className="ac-card vehicle-card">
      <div className="vehicle-card-image">
        {vehicle.imageUrl
          ? <img src={vehicle.imageUrl} alt={`${vehicle.manufacturer} ${vehicle.model}`} />
          : <CarFront size={40} />}
      </div>

      <div className="vehicle-card-body">
        <h3>{vehicle.manufacturer} {vehicle.model}</h3>
        <p className="ac-muted">{vehicle.year} · {vehicle.vehicleType} · {vehicle.fuelType}</p>
        <span className="vehicle-reg">{vehicle.registrationNumber}</span>
      </div>

      <div className="vehicle-card-actions">
        <Link to={`/vehicles/${vehicle.id}`} className="ac-btn ac-btn-outline"><Eye size={15} /> View</Link>
        <Link to={`/vehicles/${vehicle.id}/edit`} className="ac-btn ac-btn-outline"><Pencil size={15} /> Edit</Link>
        <button className="ac-btn ac-btn-emergency" onClick={() => onDelete(vehicle)}>
          <Trash2 size={15} /> Delete
        </button>
      </div>
    </article>
  );
}

function Vehicles() {
  const user = useCurrentUser();
  const location = useLocation();

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(location.state?.message || "");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user === undefined) return;      // still checking login
    if (user === null) {                 // logged out
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    getMyVehicles(user.uid)
      .then((list) => { if (!cancelled) setVehicles(list); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [user]);

  async function handleDelete(vehicle) {
    if (!window.confirm(`Delete ${vehicle.manufacturer} ${vehicle.model}? This cannot be undone.`)) return;

    try {
      await deleteVehicle(vehicle.id, vehicle.imageUrl);
      setVehicles((prev) => prev.filter((v) => v.id !== vehicle.id));
      setError("");
      setMessage("Vehicle deleted successfully.");
    } catch (err) {
      setMessage("");
      setError(err.message);
    }
  }

  return (
    <DashboardLayout
      title="My Vehicles"
      subtitle="View, add, edit and remove the vehicles registered to your account."
      navItems={ownerNavigation}
    >
      <div className="vehicle-toolbar">
        <Link to="/add-vehicle" className="ac-btn ac-btn-primary"><Plus size={17} /> Add Vehicle</Link>
      </div>

      {message && <div className="flash flash-success">{message}</div>}
      {error && <div className="flash flash-error">{error}</div>}

      {user === null && (
        <div className="ac-card vehicle-empty-state">
          <p>Please log in to manage your vehicles.</p>
          <Link to="/login" className="ac-btn ac-btn-outline">Go to Login</Link>
        </div>
      )}

      {loading && user !== null && <p className="ac-muted">Loading your vehicles...</p>}

      {user && !loading && vehicles.length === 0 && (
        <div className="ac-card vehicle-empty-state">
          <CarFront size={35} />
          <h3>No vehicles yet</h3>
          <p>Add your first vehicle to start managing services.</p>
          <Link to="/add-vehicle" className="ac-btn ac-btn-primary"><Plus size={17} /> Add Vehicle</Link>
        </div>
      )}

      {user && !loading && vehicles.length > 0 && (
        <div className="vehicle-grid">
          {vehicles.map((v) => (
            <VehicleCard key={v.id} vehicle={v} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export default Vehicles;
