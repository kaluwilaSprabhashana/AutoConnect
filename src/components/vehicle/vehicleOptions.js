export const MANUFACTURERS = [
  "Toyota", "Honda", "Nissan", "Mitsubishi", "Suzuki", "Hyundai",
  "Kia", "Ford", "BMW", "Mercedes-Benz", "Other"
];
export const VEHICLE_TYPES = ["Car", "Van", "Bike", "SUV", "Truck", "Other"];
export const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric"];

// NEW: years from current year +1 back to 1950, newest first
const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from(
  { length: CURRENT_YEAR + 1 - 1950 + 1 },
  (_, i) => String(CURRENT_YEAR + 1 - i)
);

export const emptyVehicle = {
  manufacturer: "",
  model: "",
  year: "",
  registrationNumber: "",
  vehicleType: "",
  fuelType: ""
};

export function validateVehicle(v) {
  const errors = {};
  const maxYear = new Date().getFullYear() + 1;

  // Manufacturer
  if (!v.manufacturer) errors.manufacturer = "Select a manufacturer.";

  // Model — required, 1–50 chars, no leading/trailing blank
  if (!v.model || !v.model.trim()) {
    errors.model = "Enter the model.";
  } else if (v.model.trim().length < 1 || v.model.trim().length > 50) {
    errors.model = "Model must be 1–50 characters.";
  }

  // Year — required, must be a valid year between 1950 and maxYear
  if (!v.year) {
    errors.year = "Select the manufacturing year.";
  } else if (
    !Number.isInteger(Number(v.year)) ||
    Number(v.year) < 1950 ||
    Number(v.year) > maxYear
  ) {
    errors.year = `Year must be between 1950 and ${maxYear}.`;
  }

  // Registration number — required, 2–20 chars
  if (!v.registrationNumber || !v.registrationNumber.trim()) {
    errors.registrationNumber = "Enter the registration number.";
  } else if (
    v.registrationNumber.trim().length < 2 ||
    v.registrationNumber.trim().length > 20
  ) {
    errors.registrationNumber = "Registration number must be 2–20 characters.";
  }

  // Vehicle type
  if (!v.vehicleType) errors.vehicleType = "Select a vehicle type.";

  // Fuel type
  if (!v.fuelType) errors.fuelType = "Select a fuel type.";

  return errors;
}

// Clean the values before saving to Firestore
export function toVehicleData(v) {
  return {
    manufacturer: v.manufacturer,
    model: v.model.trim(),
    year: Number(v.year),
    registrationNumber: v.registrationNumber.trim().toUpperCase(),
    vehicleType: v.vehicleType,
    fuelType: v.fuelType
  };
}