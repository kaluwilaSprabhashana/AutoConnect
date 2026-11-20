import { useEffect, useState } from "react";
import { Link, useParams, useLocation, useNavigate } from "react-router-dom";
import { CarFront, ArrowLeft, Pencil, Trash2 } from "lucide-react";
import DashboardLayout from "../components/DashboardLayout";
import { ownerNavigation } from "../components/vehicle/vehicleNav";
import "../components/vehicle/vehicle.css";
import useCurrentUser from "../hooks/useCurrentUser";
import { getVehicle, deleteVehicle } from "../services/vehicleService";

function VehicleDetails() {
  const { id } = useParams();
  const user = useCurrentUser();
  const location = useLocation();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(location.state?.message || "");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user === undefined) return;
    if (user === null) {
      setLoading(false);
      setError("Please log in to view this vehicle.");
      return;
    }

    let cancelled = false;
    getVehicle(id, user.uid)
      .then((data) => { if (!cancelled) setVehicle(data); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [id, user]);

  async function handleDelete() {
    if (!window.confirm("Delete this vehicle? This cannot be undone.")) return;
    try {
      await deleteVehicle(vehicle.id, vehicle.imageUrl);
      navigate("/vehicles", { state: { message: "Vehicle deleted successfully." } });
    } catch (err) {
      setError(err.message);
    }
  }

  const addedOn = vehicle?.createdAt?.toDate?.().toLocaleDateString();

  return (
    <DashboardLayout
      title="Vehicle Details"
      subtitle="Full information about this vehicle."
      navItems={ownerNavigation}
    >
      <Link to="/vehicles" className="back-link"><ArrowLeft size={15} /> Back to My Vehicles</Link>

      {message && <div className="flash flash-success">{message}</div>}
      {error && <div className="flash flash-error">{error}</div>}
      {loading && <p className="ac-muted">Loading vehicle...</p>}

      {vehicle && (
        <div className="vehicle-detail-layout">
          <section className="ac-card vehicle-detail-image">
            {vehicle.imageUrl
              ? <img src={vehicle.imageUrl} alt={`${vehicle.manufacturer} ${vehicle.model}`} />
              : <CarFront size={50} />}
          </section>

          <section className="ac-card">
            <h2>{vehicle.manufacturer} {vehicle.model}</h2>
            <span className="vehicle-reg">{vehicle.registrationNumber}</span>

            <dl className="vehicle-detail-list">
              <div><dt>Manufacturer</dt><dd>{vehicle.manufacturer}</dd></div>
              <div><dt>Model</dt><dd>{vehicle.model}</dd></div>
              <div><dt>Manufacturing Year</dt><dd>{vehicle.year}</dd></div>
              <div><dt>Registration Number</dt><dd>{vehicle.registrationNumber}</dd></div>
              <div><dt>Vehicle Type</dt><dd>{vehicle.vehicleType}</dd></div>
              <div><dt>Fuel Type</dt><dd>{vehicle.fuelType}</dd></div>
              {addedOn && <div><dt>Added On</dt><dd>{addedOn}</dd></div>}
            </dl>

            <div className="vehicle-actions">
              <Link to={`/vehicles/${vehicle.id}/edit`} className="ac-btn ac-btn-primary">
                <Pencil size={15} /> Edit
              </Link>
              <button className="ac-btn ac-btn-emergency" onClick={handleDelete}>
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}

export default VehicleDetails;
