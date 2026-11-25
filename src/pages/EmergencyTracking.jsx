import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, LifeBuoy, MapPin, Clock, CheckCircle, Phone, User, AlertTriangle,
} from "lucide-react";
import { doc, onSnapshot } from "firebase/firestore";
import DashboardLayout from "../components/DashboardLayout";
import MapView from "../components/MapView";
import { db } from "../firebase/config";
import "./EmergencyTracking.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

function EmergencyTracking() {
  const { id } = useParams();
  const [req, setReq] = useState(null);
  const [mechanic, setMechanic] = useState(null);

  useEffect(() => {
    if (!id) return;
    const unsub = onSnapshot(doc(db, "emergencyRequests", id), (snap) => {
      if (snap.exists()) setReq({ id: snap.id, ...snap.data() });
    });
    return () => unsub();
  }, [id]);

  useEffect(() => {
    if (!req?.mechanicId) { setMechanic(null); return; }
    const unsub = onSnapshot(doc(db, "mechanics", req.mechanicId), (snap) => {
      if (snap.exists()) setMechanic({ id: snap.id, ...snap.data() });
    });
    return () => unsub();
  }, [req?.mechanicId]);

  const markers = [];
  if (req?.lat && req?.lng) {
    markers.push({ id: "owner", lat: req.lat, lng: req.lng, label: "Your location", color: "#E8753E" });
  }
  const mCoords = mechanic?.location?.coords;
  if (mCoords?.lat && mCoords?.lng) {
    markers.push({ id: "mech", lat: mCoords.lat, lng: mCoords.lng, label: "Mechanic", color: "#42C98A" });
  }

  return (
    <DashboardLayout
      title="Track Emergency Request"
      subtitle="Live status and location of your roadside assistance request."
      navItems={ownerNavigation}
    >
      <Link to="/emergency-history" className="back-link">
        <ArrowLeft size={15} /> Back to Emergency History
      </Link>

      {!req && <p className="ac-muted">Loading request...</p>}

      {req && (
        <div className="et-layout">
          <section className="ac-card et-main">
            <div className="et-head">
              <div className="et-icon"><LifeBuoy size={22} /></div>
              <div>
                <h2>{req.problem}</h2>
                <p className="ac-muted">{req.location}</p>
              </div>
              <span className={`eh-status ${req.status || "pending"}`}>
                {req.status || "pending"}
              </span>
            </div>

            <div className="et-meta">
              <div><MapPin size={14} /> {req.location}</div>
              <div><Clock size={14} /> {req.createdAt?.toDate?.().toLocaleString()}</div>
              <div><Phone size={14} /> {req.phone}</div>
            </div>

            {req.description && (
              <div className="et-desc">
                <strong>Description</strong>
                <p>{req.description}</p>
              </div>
            )}

            {req.status === "pending" && (
              <div className="et-info pending">
                <AlertTriangle size={16} />
                <span>Waiting for a nearby mechanic to accept your request.</span>
              </div>
            )}

            {req.mechanicName && (
              <div className="et-info accepted">
                <CheckCircle size={16} />
                <div>
                  <strong>{req.mechanicName} accepted your request</strong>
                  {mechanic?.verificationStatus === "verified" ? (
                    <span
                      style={{
                        marginLeft: 8,
                        padding: "2px 8px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 700,
                        background: "rgba(66, 201, 138, 0.18)",
                        color: "#42C98A",
                      }}
                    >
                      ✓ Verified Mechanic
                    </span>
                  ) : (
                    <span
                      style={{
                        marginLeft: 8,
                        padding: "2px 8px",
                        borderRadius: 999,
                        fontSize: 11,
                        fontWeight: 700,
                        background: "rgba(232, 182, 90, 0.18)",
                        color: "#E8B65A",
                      }}
                    >
                      Unverified
                    </span>
                  )}
                  {mechanic?.fullName && <span> · {mechanic.fullName}</span>}
                  {mechanic?.phone && (
                    <>
                      <br />
                      <a href={`tel:${mechanic.phone}`} className="et-phone-link">
                        <Phone size={13} /> Call {mechanic.phone}
                      </a>
                    </>
                  )}
                </div>
              </div>
            )}

            {mechanic?.location?.label && (
              <div className="et-info mechanic-loc">
                <User size={15} />
                <span>Mechanic current location: {mechanic.location.label}</span>
              </div>
            )}
          </section>

          <section className="ac-card et-map-card">
            <h3>Live Map</h3>
            <p className="ac-muted">Your request and mechanic location.</p>
            {markers.length === 0 ? (
              <p className="et-map-empty">Waiting for location data...</p>
            ) : (
              <MapView markers={markers} height={360} />
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}

export default EmergencyTracking;