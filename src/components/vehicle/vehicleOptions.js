export const MANUFACTURERS = [
  "Toyota", "Honda", "Nissan", "Mitsubishi", "Suzuki", "Hyundai",
  "Kia", "Ford", "BMW", "Mercedes-Benz", "Other"
];
export const VEHICLE_TYPES = ["Car", "Van", "Bike", "SUV", "Truck", "Other"];
export const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric"];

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

  if (!v.manufacturer) errors.manufacturer = "Select a manufacturer.";
  if (!v.model.trim()) errors.model = "Enter the model.";

  if (!v.year) {
    errors.year = "Enter the manufacturing year.";
  } else if (!Number.isInteger(Number(v.year)) || Number(v.year) < 1950 || Number(v.year) > maxYear) {
    errors.year = `Year must be between 1950 and ${maxYear}.`;
  }

  if (!v.registrationNumber.trim()) errors.registrationNumber = "Enter the registration number.";
  if (!v.vehicleType) errors.vehicleType = "Select a vehicle type.";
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
