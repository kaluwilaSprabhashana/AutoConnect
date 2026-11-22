import { BrowserRouter, Routes, Route } from "react-router-dom";
import ServiceDetails from "./pages/ServiceDetails";
import BookingDetails from "./pages/BookingDetails";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import OwnerDashboard from "./pages/OwnerDashboard";
import OwnerHistory from "./pages/OwnerHistory";
import OwnerProfile from "./pages/OwnerProfile";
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
import AdminLogin from "./pages/AdminLogin";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminHome from "./pages/admin/AdminHome";
import ManageUsers from "./pages/admin/ManageUsers";
import VerifyMechanics from "./pages/admin/VerifyMechanics";
import VerifyCompanies from "./pages/admin/VerifyCompanies";
import ManageServices from "./pages/admin/ManageServices";
import EmergencyRequests from "./pages/admin/EmergencyRequests";
import ManageComplaints from "./pages/admin/ManageComplaints";
import ManageReviews from "./pages/admin/ManageReviews";
import Transactions from "./pages/admin/Transactions";
import AdminReports from "./pages/admin/AdminReports";
import AdminSettings from "./pages/admin/AdminSettings";
import StationDashboard from "./pages/StationDashboard";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/owner-dashboard" element={<OwnerDashboard />} />
        <Route path="/owner-history" element={<OwnerHistory />} />
        <Route path="/owner-profile" element={<OwnerProfile />} />

        {/* Vehicle management */}
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/add-vehicle" element={<AddVehicle />} />
        <Route path="/vehicles/:id" element={<VehicleDetails />} />
        <Route path="/vehicles/:id/edit" element={<EditVehicle />} />

        {/* Services and Bookings */}
        <Route path="/services" element={<Services />} />
        <Route path="/booking" element={<Booking />} />
        
        {/* 👇 THIS IS THE LINE THAT WAS UPDATED */}
        <Route path="/services/:stationId/:serviceId" element={<ServiceDetails />} />
        
        <Route path="/booking/:id" element={<BookingDetails />} />

        {/* Emergencies */}
        <Route path="/emergency" element={<Emergency />} />
        <Route path="/emergency-history" element={<EmergencyHistory />} />
        <Route path="/emergency/:id" element={<EmergencyTracking />} />

        {/* Dashboards */}
        <Route path="/mechanic-dashboard" element={<MechanicDashboard />} />
        <Route path="/station-dashboard" element={<StationDashboard />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />

        {/* Admin Section */}
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminHome />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="mechanics" element={<VerifyMechanics />} />
          <Route path="companies" element={<VerifyCompanies />} />
          <Route path="services" element={<ManageServices />} />
          <Route path="emergencies" element={<EmergencyRequests />} />
          <Route path="complaints" element={<ManageComplaints />} />
          <Route path="reviews" element={<ManageReviews />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;