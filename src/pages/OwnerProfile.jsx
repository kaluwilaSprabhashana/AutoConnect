import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Save,
  LogOut,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { signOut } from "firebase/auth";

import DashboardLayout from "../components/DashboardLayout";
import { auth, db } from "../firebase/config";
import useCurrentUser from "../hooks/useCurrentUser";
import "./OwnerProfile.css";

const ownerNavigation = [
  { label: "Overview", path: "/owner-dashboard", icon: "dashboard" },
  { label: "My Vehicles", path: "/vehicles", icon: "vehicles" },
  { label: "Find Services", path: "/services", icon: "services" },
  { label: "My Bookings", path: "/booking", icon: "bookings" },
  { label: "Emergency Help", path: "/emergency", icon: "emergency" },
];

function OwnerProfile() {
  const user = useCurrentUser();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    bio: "",
  });

  useEffect(() => {
    if (user === undefined) return;
    if (user === null) {
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          const d = snap.data();
          setForm({
            name: d.name || "",
            email: d.email || user.email || "",
            phone: d.phone || "",
            location: d.location || "",
            bio: d.bio || "",
          });
        } else {
          setForm((f) => ({ ...f, email: user.email || "" }));
        }
      } catch (err) {
        console.error("Profile load error:", err);
        setError("Unable to load your profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setMessage("");
    setError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          location: form.location.trim(),
          bio: form.bio.trim(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setMessage("Profile saved successfully.");
    } catch (err) {
      console.error("Profile save error:", err);
      setError("Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (err) {
      console.error(err);
    }
  };

  const initials = (form.name || "AC")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <DashboardLayout
      title="My Account"
      subtitle="Manage your personal details and preferences."
      navItems={ownerNavigation}
    >
      <button
        className="profile-back"
        onClick={() => navigate("/owner-dashboard")}
      >
        <ArrowLeft size={15} /> Back to Dashboard
      </button>

      {loading && <p className="ac-muted">Loading profile...</p>}

      {!loading && !user && (
        <div className="ac-card profile-guest">
          <AlertTriangle size={30} />
          <h3>You are not logged in</h3>
          <p>Please log in to view and edit your profile.</p>
          <button
            className="ac-btn ac-btn-primary"
            onClick={() => navigate("/login")}
          >
            Go to Login
          </button>
        </div>
      )}

      {!loading && user && (
        <div className="profile-layout">
          {/* Left summary card */}
          <aside className="ac-card profile-summary">
            <div className="profile-avatar">{initials}</div>
            <h3>{form.name || "Your Name"}</h3>
            <p className="profile-role">Vehicle Owner</p>

            <div className="profile-summary-meta">
              <span>
                <Mail size={13} /> {form.email || "—"}
              </span>
              <span>
                <Phone size={13} /> {form.phone || "—"}
              </span>
              <span>
                <MapPin size={13} /> {form.location || "—"}
              </span>
            </div>

            <div className="profile-security">
              <ShieldCheck size={16} />
              <div>
                <strong>Account secured</strong>
                <p>Your details are stored safely with Firebase Auth.</p>
              </div>
            </div>

            <button className="profile-logout" onClick={handleLogout}>
              <LogOut size={15} /> Logout
            </button>
          </aside>

          {/* Right form */}
          <section className="ac-card profile-form-card">
            <div className="profile-form-head">
              <div className="profile-form-icon">
                <User size={20} />
              </div>
              <div>
                <h2>Personal Information</h2>
                <p>Update your name, contact details, and bio.</p>
              </div>
            </div>

            <form className="profile-form" onSubmit={handleSave}>
              <div className="profile-field">
                <label>Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  required
                />
              </div>

              <div className="profile-field">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="profile-field">
                <label>Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+94 77 123 4567"
                />
              </div>

              <div className="profile-field">
                <label>Location</label>
                <input
                  type="text"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="City / area"
                />
              </div>

              <div className="profile-field profile-field-full">
                <label>Bio</label>
                <textarea
                  name="bio"
                  rows={4}
                  value={form.bio}
                  onChange={handleChange}
                  placeholder="A short description about you"
                />
              </div>

              {error && <div className="profile-flash error">{error}</div>}
              {message && (
                <div className="profile-flash success">
                  <CheckCircle size={15} /> {message}
                </div>
              )}

              <div className="profile-form-actions">
                <button
                  type="button"
                  className="ac-btn ac-btn-outline"
                  onClick={() => navigate("/owner-dashboard")}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ac-btn ac-btn-primary"
                  disabled={saving}
                >
                  <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}

export default OwnerProfile;