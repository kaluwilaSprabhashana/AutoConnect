import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wrench,
  Navigation,
  Clock,
  Search,
  Tag,
  MapPin,
  LocateFixed,
  Loader2,
  ArrowUpRight,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import DashboardLayout from "../components/DashboardLayout";
import { db } from "../firebase/config";
import "./Services.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

const serviceCategories = [
  "All",
  "Engine Repair",
  "Oil Change",
  "Tyre Services",
  "Battery Services",
  "Vehicle Washing",
  "Full Vehicle Service",
  "Brake Repair",
  "AC Repair",
  "Suspension",
  "Electrical Repair",
];

// Haversine Formula: Calculates real distance in KM between two GPS coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return (R * c).toFixed(1);
}

function Services() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    async function fetchStationServices() {
      try {
        // Fetch all service stations
        const snapshot = await getDocs(collection(db, "serviceStations"));
        
        let allServices = [];

        // Loop through each station and extract their services array
        snapshot.forEach((doc) => {
          const stationData = doc.data();
          const stationServices = stationData.services || [];
          const isVerified = stationData.verificationStatus === "verified";

          // Add station details to each service so owners can see who is offering it
          const servicesWithStationInfo = stationServices.map((srv) => ({
            id: `${doc.id}-${srv.id}`, // Unique ID for React lists
            stationId: doc.id,           // Station's Firestore ID
            serviceId: srv.id,           // Service's ID
            ...srv,
            providerName: stationData.companyName || "Unknown Station",
            location: stationData.address || "Location not set",
            // If the station saves lat/lng later, you can add them here:
            lat: stationData.lat || null,
            lng: stationData.lng || null,
            isVerified,
          }));

          allServices = [...allServices, ...servicesWithStationInfo];
        });

        setServices(allServices);
      } catch (error) {
        console.error("Error fetching station services:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchStationServices();
  }, []);

  // Real GPS Location logic
  const handleFindNearMe = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });

        setLocating(false);
      },
      (error) => {
        setLocating(false);
        alert("Unable to retrieve your location. Please allow location access.");
      }
    );
  };

  // Filter by Search & Category
  let filtered = services.filter((s) => {
    const matchesSearch =
      s.title?.toLowerCase().includes(search.toLowerCase()) || // Using title instead of serviceName
      s.providerName?.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || s.category === category;

    return matchesSearch && matchesCategory;
  });

  // Calculate distance and sort nearest services first
  if (userLocation) {
    filtered = filtered
      .map((service) => {
        const svcLat = service.lat;
        const svcLng = service.lng;

        if (svcLat && svcLng) {
          const distance = calculateDistance(
            userLocation.lat,
            userLocation.lng,
            svcLat,
            svcLng
          );

          return { ...service, distance };
        }

        return { ...service, distance: null };
      })
      .sort((a, b) => {
        if (a.distance === null) return 1;
        if (b.distance === null) return -1;

        return parseFloat(a.distance) - parseFloat(b.distance);
      });
  }

  return (
    <DashboardLayout
      title="Find Services"
      subtitle="Browse available vehicle services and book with a trusted provider."
      navItems={ownerNavigation}
    >
      <div className="services-page">

        {/* Hero Section */}
        <section className="services-hero">
          <div className="services-hero-content">
            <div className="services-eyebrow">
              <Sparkles size={14} />
              AUTOCONNECT SERVICES
            </div>

            <h1>
              Find the right care
              <br />
              <span>for your vehicle.</span>
            </h1>

            <p>
              Discover trusted automotive professionals, explore available
              services and book your next vehicle appointment with ease.
            </p>
          </div>

          <div className="services-hero-visual">
            <div className="hero-icon-circle">
              <Wrench size={48} strokeWidth={1.5} />
            </div>

            <div className="hero-floating-icon hero-float-one">
              <MapPin size={19} />
            </div>

            <div className="hero-floating-icon hero-float-two">
              <Clock size={19} />
            </div>
          </div>
        </section>

        {/* Search Section */}
        <section className="services-search-section">

          <div className="services-section-heading">
            <div>
              <h2>Explore services</h2>
              <p>What does your vehicle need today?</p>
            </div>

            <span className="services-count">
              {services.length} SERVICES AVAILABLE
            </span>
          </div>

          <div className="services-toolbar">

            <div className="services-search-box">
              <Search size={19} />

              <input
                type="text"
                placeholder="Search by service or provider..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              {search && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <button
              onClick={handleFindNearMe}
              disabled={locating}
              className={`services-location-btn ${
                userLocation ? "location-active" : ""
              }`}
            >
              {locating ? (
                <Loader2 size={18} className="spin-anim" />
              ) : (
                <LocateFixed size={18} />
              )}

              <span>
                {locating
                  ? "Locating..."
                  : userLocation
                  ? "Location Found"
                  : "Use My Location"}
              </span>
            </button>

          </div>

          {userLocation && (
            <div className="location-status">
              <MapPin size={15} />
              <span>
                Your location is active. Services are sorted by distance.
              </span>
            </div>
          )}

        </section>

        {/* Category Filters */}
        <section className="services-filter-section">

          <div className="filter-heading">
            <div className="filter-heading-title">
              <SlidersHorizontal size={17} />
              <h3>Filter by category</h3>
            </div>
          </div>

          <div className="services-categories">

            {serviceCategories.map((cat) => (
              <button
                key={cat}
                className={`category-chip ${
                  category === cat ? "active" : ""
                }`}
                onClick={() => setCategory(cat)}
              >
                {cat === "All" && <Tag size={14} />}
                {cat}
              </button>
            ))}

          </div>

        </section>

        {/* Services Results */}
        <section className="services-results-section">

          <div className="services-results-heading">
            <div>
              <h2>
                {category === "All" ? "Available services" : category}
              </h2>

              <p>
                {filtered.length} service
                {filtered.length !== 1 ? "s" : ""} found
              </p>
            </div>
          </div>

          {loading ? (

            <div className="services-empty">
              <Loader2 size={34} className="spin-anim" />
              <h3>Loading services...</h3>
              <p>Please wait while we load available service providers.</p>
            </div>

          ) : filtered.length === 0 ? (

            <div className="services-empty">
              <div className="empty-icon">
                <Wrench size={35} />
              </div>

              <h3>No services found</h3>

              <p>
                We couldn't find any matching services. Try another search
                or select a different category.
              </p>

              <button
                className="services-reset-btn"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
              >
                Clear filters
              </button>
            </div>

          ) : (

            <div className="services-grid">

              {filtered.map((service) => (

                <article
                  key={service.id}
                  className="service-card ac-card"
                >

                  {/* Card Header */}
                  <div className="service-card-head">

                    <span className="service-category-badge">
                      <Tag size={13} />
                      {service.category}
                    </span>

                    <div className="service-card-icon">
                      <Wrench size={20} />
                    </div>

                  </div>

                  {/* Card Content */}
                  <div className="service-card-content">

                    {/* Uses 'title' from the StationServices form */}
                    <h3>{service.title}</h3>

                    <p className="service-provider">
                      <span className="provider-dot"></span>
                      {service.providerName}
                    </p>
<span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        marginTop: 6,
                        padding: "3px 9px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 700,
                        background: service.isVerified
                          ? "rgba(66, 201, 138, 0.14)"
                          : "rgba(232, 182, 90, 0.14)",
                        color: service.isVerified ? "#42C98A" : "#E8B65A",
                      }}
                    >
                      {service.isVerified ? "✓ Verified Station" : "Not Verified"}
                    </span>

                    
                    <p className="service-desc ac-muted">
                      {service.description}
                    </p>

                  </div>

                  {/* Service Details */}
                  <div className="service-meta">

                    {service.distance ? (

                      <span className="service-meta-item distance-text">
                        <Navigation size={15} />
                        {service.distance} km away
                      </span>

                    ) : (

                      <span className="service-meta-item">
                        <MapPin size={15} />
                        {service.location}
                      </span>

                    )}

                    <span className="service-meta-item">
                      <Clock size={15} />
                      {service.duration}
                    </span>

                  </div>

                  {/* Card Footer */}
                  <div className="service-card-footer">

                    <div className="service-price">
                      <span>Starting from</span>

                      <strong>
                        Rs. {Number(service.price)?.toLocaleString()}
                      </strong>
                    </div>

                    {/* Passes BOTH stationId AND serviceId so the next page can read them perfectly */}
                    <button
                      className="ac-btn ac-btn-primary service-book-btn"
                      onClick={() => navigate(`/services/${service.stationId}/${service.serviceId}`)}
                    >
                      View & Book
                      <ArrowUpRight size={16} />
                    </button>

                  </div>

                </article>

              ))}

            </div>

          )}

        </section>

      </div>
    </DashboardLayout>
  );
}

export default Services;