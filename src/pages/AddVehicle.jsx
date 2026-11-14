import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import VehicleForm from "../components/vehicle/VehicleForm";
import { ownerNavigation } from "../components/vehicle/vehicleNav";
import { toVehicleData } from "../components/vehicle/vehicleOptions";
import "../components/vehicle/vehicle.css";
import useCurrentUser from "../hooks/useCurrentUser";
import { createVehicle } from "../services/vehicleService";

function AddVehicle() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(values, imageFile) {
    if (!user) {
      setError("You must be logged in to add a vehicle.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await createVehicle(user.uid, toVehicleData(values), imageFile);
      navigate("/vehicles", { state: { message: "Vehicle added successfully." } });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <DashboardLayout
      title="Add Vehicle"
      subtitle="Register a vehicle to your account."
      navItems={ownerNavigation}
    >
      {error && <div className="flash flash-error">{error}</div>}

      <VehicleForm
        submitLabel="Add Vehicle"
        saving={saving}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/vehicles")}
      />
    </DashboardLayout>
  );
}

export default AddVehicle;
