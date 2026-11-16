import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import VehicleForm from "../components/vehicle/VehicleForm";
import { ownerNavigation } from "../components/vehicle/vehicleNav";
import { toVehicleData } from "../components/vehicle/vehicleOptions";
import "../components/vehicle/vehicle.css";
import useCurrentUser from "../hooks/useCurrentUser";
import { getVehicle, updateVehicle } from "../services/vehicleService";

function EditVehicle() {
  const { id } = useParams();
  const user = useCurrentUser();
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user === undefined) return;
    if (user === null) {
      setLoading(false);
      setError("Please log in to edit this vehicle.");
      return;
    }

    let cancelled = false;
    getVehicle(id, user.uid)
      .then((data) => { if (!cancelled) setVehicle(data); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [id, user]);

  async function handleSubmit(values, imageFile) {
    setSaving(true);
    setError("");
    try {
      await updateVehicle(id, user.uid, toVehicleData(values), imageFile, vehicle.imageUrl);
      navigate(`/vehicles/${id}`, { state: { message: "Vehicle updated successfully." } });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  const initialValues = vehicle && {
    manufacturer: vehicle.manufacturer,
    model: vehicle.model,
    year: String(vehicle.year),
    registrationNumber: vehicle.registrationNumber,
    vehicleType: vehicle.vehicleType,
    fuelType: vehicle.fuelType
  };

  return (
    <DashboardLayout
      title="Edit Vehicle"
      subtitle="Update your vehicle's details."
      navItems={ownerNavigation}
    >
      {error && <div className="flash flash-error">{error}</div>}
      {loading && <p className="ac-muted">Loading vehicle...</p>}

      {vehicle && (
        <VehicleForm
          key={vehicle.id}
          initialValues={initialValues}
          existingImageUrl={vehicle.imageUrl}
          submitLabel="Save Changes"
          saving={saving}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/vehicles/${id}`)}
        />
      )}
    </DashboardLayout>
  );
}

export default EditVehicle;
