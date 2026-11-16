import { useState } from "react";
import {
  MANUFACTURERS, VEHICLE_TYPES, FUEL_TYPES, emptyVehicle, validateVehicle
} from "./vehicleOptions";

const MAX_IMAGE_MB = 5;

function Field({ label, error, children, full = false }) {
  return (
    <div className={`ac-form-group ${full ? "full" : ""}`}>
      <label>{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

function VehicleForm({
  initialValues = emptyVehicle,
  existingImageUrl = "",
  submitLabel = "Save",
  saving = false,
  onSubmit,
  onCancel
}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(existingImageUrl);
  const [formError, setFormError] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("Please choose an image file (JPG, PNG, etc.).");
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setFormError(`Image must be ${MAX_IMAGE_MB} MB or smaller.`);
      return;
    }

    setFormError("");
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  }

  function handleSubmit(e) {
    e.preventDefault();
    const found = validateVehicle(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSubmit(values, imageFile);
  }

  return (
    <form className="ac-card ac-form" onSubmit={handleSubmit} noValidate>
      {formError && <div className="flash flash-error">{formError}</div>}

      <div className="vehicle-form-grid">
        <Field label="Manufacturer" error={errors.manufacturer}>
          <select name="manufacturer" value={values.manufacturer} onChange={handleChange}>
            <option value="">Select manufacturer</option>
            {MANUFACTURERS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>

        <Field label="Model" error={errors.model}>
          <input name="model" placeholder="e.g. Aqua" value={values.model} onChange={handleChange} />
        </Field>

        <Field label="Manufacturing Year" error={errors.year}>
          <input
            name="year"
            type="number"
            placeholder="e.g. 2019"
            value={values.year}
            onChange={handleChange}
          />
        </Field>

        <Field label="Registration Number" error={errors.registrationNumber}>
          <input
            name="registrationNumber"
            placeholder="e.g. CAB-1234"
            value={values.registrationNumber}
            onChange={handleChange}
          />
        </Field>

        <Field label="Vehicle Type" error={errors.vehicleType}>
          <select name="vehicleType" value={values.vehicleType} onChange={handleChange}>
            <option value="">Select type</option>
            {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>

        <Field label="Fuel Type" error={errors.fuelType}>
          <select name="fuelType" value={values.fuelType} onChange={handleChange}>
            <option value="">Select fuel type</option>
            {FUEL_TYPES.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </Field>

        <Field label="Vehicle Image (optional)" full>
          <input type="file" accept="image/*" onChange={handleImage} />
          {preview && <img src={preview} alt="Vehicle preview" className="vehicle-preview" />}
        </Field>
      </div>

      <div className="vehicle-form-actions">
        {onCancel && (
          <button type="button" className="ac-btn ac-btn-outline" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="ac-btn ac-btn-primary" disabled={saving}>
          {saving ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default VehicleForm;
