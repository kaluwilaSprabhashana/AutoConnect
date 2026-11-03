import "./OwnerDashboard.css";
import {
  CarFront,
  CalendarCheck,
  Wrench,
  ClipboardCheck,
  Plus,
  ArrowUpRight,
  LifeBuoy
} from "lucide-react";

import DashboardLayout from "../components/DashboardLayout";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" }
];

const statistics = [
  {
    label: "Registered Vehicles",
    value: "02",
    icon: CarFront
  },
  {
    label: "Total Bookings",
    value: "04",
    icon: CalendarCheck
  },
  {
    label: "Active Services",
    value: "01",
    icon: Wrench
  },
  {
    label: "Completed Services",
    value: "08",
    icon: ClipboardCheck
  }
];

function OwnerDashboard() {
  return (
    <DashboardLayout
      title="Welcome Back"
      subtitle="Manage your vehicles, bookings and automotive services."
      navItems={ownerNavigation}
    >

      <div className="owner-stats">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div className="owner-stat-card" key={item.label}>
              <div className="owner-stat-top">
                <span>{item.label}</span>
                <Icon size={20} />
              </div>

              <h2>{item.value}</h2>
              <span className="owner-stat-note">
                Your account overview
              </span>
            </div>
          );
        })}
      </div>

      <div className="owner-grid">

        <section className="ac-card">
          <div className="owner-section-heading">
            <div>
              <h2>My Vehicles</h2>
              <p className="ac-muted">
                Your registered vehicles
              </p>
            </div>

            <a href="/vehicles" className="owner-text-link">
              View All <ArrowUpRight size={15} />
            </a>
          </div>

          <div className="vehicle-empty">
            <CarFront size={35} />
            <h3>No vehicle details displayed yet</h3>
            <p>Add a vehicle to manage its services and maintenance.</p>

            <a href="/add-vehicle" className="ac-btn ac-btn-primary">
              <Plus size={17} /> Add Vehicle
            </a>
          </div>
        </section>

        <section className="owner-emergency">
          <div className="emergency-icon">
            <LifeBuoy size={26} />
          </div>

          <span className="owner-emergency-label">
            ROADSIDE ASSISTANCE
          </span>

          <h2>Vehicle trouble?</h2>
          <p>
            Request assistance from nearby mechanics and service
            providers when you need help.
          </p>

          <a href="/emergency" className="ac-btn ac-btn-emergency">
            Request Emergency Help
          </a>
        </section>

      </div>

    </DashboardLayout>
  );
}

export default OwnerDashboard;
