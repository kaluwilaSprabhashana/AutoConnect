import { BrowserRouter, Routes, Route } from "react-router-dom";
import ServiceDetails from "./pages/ServiceDetails";
import BookingDetails from "./pages/BookingDetails";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import OwnerDashboard from "./pages/OwnerDashboard";
import Vehicles from "./pages/Vehicles";
import AddVehicle from "./pages/AddVehicle";
import EditVehicle from "./pages/EditVehicle";
import VehicleDetails from "./pages/VehicleDetails";
import Services from "./pages/Services";
import Booking from "./pages/Booking";
import Emergency from "./pages/Emergency";
import MechanicDashboard from "./pages/MechanicDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import EmergencyHistory from "./pages/EmergencyHistory";
import EmergencyTracking from "./pages/EmergencyTracking";
import OwnerHistory from "./pages/OwnerHistory";
import OwnerProfile from "./pages/OwnerProfile";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/owner-dashboard" element={<OwnerDashboard />} />
        <Route path="/owner-profile" element={<OwnerProfile />} />

        {/* Vehicle management (Asma) */}
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/add-vehicle" element={<AddVehicle />} />
        <Route path="/vehicles/:id" element={<VehicleDetails />} />
        <Route path="/vehicles/:id/edit" element={<EditVehicle />} />

        <Route path="/services" element={<Services />} />
        <Route path="/booking" element={<Booking />} />
        <Route path="/services/:id" element={<ServiceDetails />} />
        <Route path="/booking/:id" element={<BookingDetails />} />
        <Route path="/emergency" element={<Emergency />} />
        <Route path="/emergency-history" element={<EmergencyHistory />} />
        <Route path="/emergency/:id" element={<EmergencyTracking />} />
        <Route path="/owner-history" element={<OwnerHistory />} />

        <Route path="/mechanic-dashboard" element={<MechanicDashboard />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;