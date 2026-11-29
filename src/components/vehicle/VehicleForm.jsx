import { useState, useMemo } from "react";
import {
  MANUFACTURERS,
  VEHICLE_TYPES,
  FUEL_TYPES,
  YEARS,
  emptyVehicle,
  validateVehicle,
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
  onCancel,
}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(existingImageUrl);
  const [formError, setFormError] = useState("");

  // Live validation — recomputed on every change
  const liveErrors = useMemo(() => validateVehicle(values), [values]);
  const isFormValid = Object.keys(liveErrors).length === 0;

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    // Clear this field's error while typing
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleBlur(e) {
    const { name } = e.target;
    setErrors((prev) => ({ ...prev, [name]: liveErrors[name] }));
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

    if (Object.keys(found).length > 0) {
      // Scroll first bad field into view
      const firstKey = Object.keys(found)[0];
      const el = document.querySelector(`[name="${firstKey}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    onSubmit(values, imageFile);
  }

  return (
    <form className="ac-card ac-form" onSubmit={handleSubmit} noValidate>
      {formError && <div className="flash flash-error">{formError}</div>}

      <div className="vehicle-form-grid">
        <Field label="Manufacturer *" error={errors.manufacturer}>
          <select
            name="manufacturer"
            value={values.manufacturer}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!errors.manufacturer}
          >
            <option value="">Select manufacturer</option>
            {MANUFACTURERS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Model *" error={errors.model}>
          <input
            name="model"
            placeholder="e.g. Aqua"
            value={values.model}
            onChange={handleChange}
            onBlur={handleBlur}
            maxLength={50}
            aria-invalid={!!errors.model}
          />
        </Field>

        <Field label="Manufacturing Year *" error={errors.year}>
          <select
            name="year"
            value={values.year}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!errors.year}
          >
            <option value="">Select year</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Registration Number *" error={errors.registrationNumber}>
          <input
            name="registrationNumber"
            placeholder="e.g. CAB-1234"
            value={values.registrationNumber}
            onChange={handleChange}
            onBlur={handleBlur}
            maxLength={20}
            aria-invalid={!!errors.registrationNumber}
          />
        </Field>

        <Field label="Vehicle Type *" error={errors.vehicleType}>
          <select
            name="vehicleType"
            value={values.vehicleType}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!errors.vehicleType}
          >
            <option value="">Select type</option>
            {VEHICLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Fuel Type *" error={errors.fuelType}>
          <select
            name="fuelType"
            value={values.fuelType}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={!!errors.fuelType}
          >
            <option value="">Select fuel type</option>
            {FUEL_TYPES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Vehicle Image (optional)" full>
          <input type="file" accept="image/*" onChange={handleImage} />
          {preview && (
            <img
              src={preview}
              alt="Vehicle preview"
              className="vehicle-preview"
            />
          )}
        </Field>
      </div>

      <div className="vehicle-form-actions">
        {onCancel && (
          <button
            type="button"
            className="ac-btn ac-btn-outline"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="ac-btn ac-btn-primary"
          disabled={saving || !isFormValid}
        >
          {saving ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default VehicleForm;