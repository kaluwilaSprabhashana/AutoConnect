import { useEffect, useState, useMemo } from "react";
import { db } from "../../firebase/config";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import {
  UserRound,
  Phone,
  BriefcaseBusiness,
  MapPin,
  FileText,
  Pencil,
  Save,
  X,
  Wrench,
} from "lucide-react";
import useCurrentUser from "../../hooks/useCurrentUser";
import "./MechanicProfile.css";

const EMPTY_PROFILE = {
  fullName: "",
  phone: "",
  experience: "",
  description: "",
  location: "",
};

// NEW: phone validator — accepts 0771234567, +94771234567, 077-123-4567, +94 77 123 4567
function validatePhone(value) {
  const trimmed = value.trim();
  if (!trimmed) return "Phone number is required.";
  const digits = trimmed.replace(/[\s\-().+]/g, "");
  if (!/^\d+$/.test(digits)) {
    return "Phone number can only contain digits, spaces, +, -, ( ).";
  }
  if (digits.length < 7 || digits.length > 15) {
    return "Phone number must be 7–15 digits.";
  }
  return "";
}

function MechanicProfile() {
  const user = useCurrentUser();
  const ready = user !== undefined;

  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [savedProfile, setSavedProfile] = useState(EMPTY_PROFILE);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // NEW: per-field errors
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    getDoc(doc(db, "mechanics", user.uid))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const d = snap.data();
          const loaded = {
            fullName: d.fullName || "",
            phone: d.phone || "",
            experience: d.experience ?? "",
            description: d.description || "",
            location: d.location || "",
          };
          setProfile(loaded);
          setSavedProfile(loaded);
          setSkills(d.skills || []);
        } else {
          setProfile(EMPTY_PROFILE);
          setSavedProfile(EMPTY_PROFILE);
          setSkills([]);
        }
      })
      .catch((err) => console.error("Profile load error:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  // NEW: live validation
  const liveErrors = useMemo(() => {
    const errs = {};

    if (!profile.fullName || !profile.fullName.trim()) {
      errs.fullName = "Full name is required.";
    } else if (profile.fullName.trim().length < 2) {
      errs.fullName = "Full name must be at least 2 characters.";
    } else if (profile.fullName.trim().length > 80) {
      errs.fullName = "Full name must be under 80 characters.";
    }

    const phoneErr = validatePhone(profile.phone);
    if (phoneErr) errs.phone = phoneErr;

    if (profile.experience === "" || profile.experience === null) {
      errs.experience = "Years of experience is required.";
    } else {
      const n = Number(profile.experience);
      if (!Number.isFinite(n) || n < 0) {
        errs.experience = "Experience must be 0 or more.";
      } else if (n > 70) {
        errs.experience = "Experience cannot exceed 70 years.";
      }
    }

    if (!profile.location || !profile.location.trim()) {
      errs.location = "Service location is required.";
    } else if (profile.location.trim().length < 3) {
      errs.location = "Location must be at least 3 characters.";
    }

    if (!profile.description || !profile.description.trim()) {
      errs.description = "Professional description is required.";
    } else if (profile.description.trim().length < 10) {
      errs.description = "Description must be at least 10 characters.";
    }

    return errs;
  }, [profile]);

  const isFormValid = Object.keys(liveErrors).length === 0;

  // NEW: set field + clear its error
  const setField = (key, value) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setField(name, value);
  };

  const handleBlur = (key) => () => {
    setFieldErrors((prev) => ({ ...prev, [key]: liveErrors[key] || "" }));
  };

  const handleEdit = () => setEditing(true);

  const handleCancel = () => {
    setProfile(savedProfile);
    setFieldErrors({});
    setEditing(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // NEW: block on validation errors
    if (!isFormValid) {
      setFieldErrors(liveErrors);
      const firstKey = Object.keys(liveErrors)[0];
      const el = document.querySelector(`[name="${firstKey}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    try {
      if (!user) {
        alert("Please log in first.");
        return;
      }

      setSaving(true);

      const payload = {
        userId: user.uid,
        fullName: profile.fullName.trim(),
        phone: profile.phone.trim(),
        experience:
          profile.experience === "" ? 0 : Number(profile.experience),
        description: profile.description.trim(),
        location: profile.location.trim(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(doc(db, "mechanics", user.uid), payload, { merge: true });

      const next = {
        fullName: payload.fullName,
        phone: payload.phone,
        experience: payload.experience,
        description: payload.description,
        location: payload.location,
      };
      setSavedProfile(next);
      setProfile(next);
      setFieldErrors({});
      setEditing(false);
      alert("Mechanic profile saved successfully!");
    } catch (error) {
      console.error("Profile save error:", error);
      alert("Failed to save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const initial = (profile.fullName || "M").trim().charAt(0).toUpperCase();

  if (!ready || loading) {
    return (
      <div className="mechanic-profile">
        <div className="profile-heading">
          <h2>My Profile</h2>
          <p>Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mechanic-profile">
      <div className="profile-heading">
        <h2>My Profile</h2>
        <p>Manage your personal and professional information.</p>
      </div>

      <div className="profile-layout">
        <div className="profile-main">
          {!editing ? (
            <div className="profile-view-card">
              <div className="profile-view-header">
                <div className="profile-avatar">{initial}</div>
                <div className="profile-view-title">
                  <h3>{profile.fullName || "Unnamed Mechanic"}</h3>
                  <p>
                    {profile.experience !== "" &&
                    profile.experience !== null &&
                    profile.experience !== undefined
                      ? `${profile.experience} year${
                          Number(profile.experience) === 1 ? "" : "s"
                        } of experience`
                      : "Experience not set"}
                  </p>
                </div>
                <button
                  type="button"
                  className="profile-edit-btn"
                  onClick={handleEdit}
                >
                  <Pencil size={15} /> Edit Profile
                </button>
              </div>

              <div className="profile-view-body">
                <div className="profile-view-row">
                  <Phone size={16} />
                  <span>{profile.phone || "Phone not set"}</span>
                </div>
                <div className="profile-view-row">
                  <MapPin size={16} />
                  <span>{profile.location || "Location not set"}</span>
                </div>
                <div className="profile-view-row">
                  <BriefcaseBusiness size={16} />
                  <span>
                    {profile.experience !== "" &&
                    profile.experience !== null &&
                    profile.experience !== undefined
                      ? `${profile.experience} year${
                          Number(profile.experience) === 1 ? "" : "s"
                        }`
                      : "Experience not set"}
                  </span>
                </div>

                <div className="profile-view-description">
                  <div className="profile-view-description-label">
                    <FileText size={16} /> Professional Description
                  </div>
                  <p>
                    {profile.description ||
                      "No description added yet. Click Edit Profile to add one."}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form
              className="mechanic-profile-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="profile-form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  value={profile.fullName}
                  onChange={handleChange}
                  onBlur={handleBlur("fullName")}
                  placeholder="Enter your full name"
                  maxLength={80}
                  aria-invalid={!!fieldErrors.fullName}
                />
                {fieldErrors.fullName && (
                  <span className="field-error">{fieldErrors.fullName}</span>
                )}
              </div>

              <div className="profile-form-group">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  name="phone"
                  value={profile.phone}
                  onChange={handleChange}
                  onBlur={handleBlur("phone")}
                  placeholder="Enter your phone number"
                  maxLength={20}
                  aria-invalid={!!fieldErrors.phone}
                />
                {fieldErrors.phone && (
                  <span className="field-error">{fieldErrors.phone}</span>
                )}
              </div>

              <div className="profile-form-group">
                <label>Years of Experience *</label>
                <input
                  type="number"
                  name="experience"
                  value={profile.experience}
                  onChange={handleChange}
                  onBlur={handleBlur("experience")}
                  placeholder="e.g. 5"
                  min="0"
                  max="70"
                  aria-invalid={!!fieldErrors.experience}
                />
                {fieldErrors.experience && (
                  <span className="field-error">{fieldErrors.experience}</span>
                )}
              </div>

              <div className="profile-form-group">
                <label>Service Location *</label>
                <input
                  type="text"
                  name="location"
                  value={profile.location}
                  onChange={handleChange}
                  onBlur={handleBlur("location")}
                  placeholder="Enter your service location"
                  maxLength={120}
                  aria-invalid={!!fieldErrors.location}
                />
                {fieldErrors.location && (
                  <span className="field-error">{fieldErrors.location}</span>
                )}
              </div>

              <div className="profile-form-group">
                <label>Professional Description *</label>
                <textarea
                  name="description"
                  value={profile.description}
                  onChange={handleChange}
                  onBlur={handleBlur("description")}
                  placeholder="Tell customers about your experience and services..."
                  rows="5"
                  maxLength={1000}
                  aria-invalid={!!fieldErrors.description}
                />
                {fieldErrors.description && (
                  <span className="field-error">
                    {fieldErrors.description}
                  </span>
                )}
              </div>

              <div className="profile-form-actions">
                <button
                  type="submit"
                  className="profile-save-button"
                  disabled={saving || !isFormValid}
                >
                  <Save size={16} /> {saving ? "Saving..." : "Save Profile"}
                </button>
                <button
                  type="button"
                  className="profile-cancel-button"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  <X size={16} /> Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="profile-side-panel">
          <div className="profile-side-card">
            <div className="profile-side-avatar">{initial}</div>
            <h3 className="profile-side-name">
              {profile.fullName || "Unnamed Mechanic"}
            </h3>
            <p className="profile-side-sub">
              {profile.location || "Location not set"}
            </p>

            <div className="profile-side-stats">
              <div className="profile-side-stat">
                <span className="profile-side-stat-value">
                  {profile.experience === "" ||
                  profile.experience === null ||
                  profile.experience === undefined
                    ? "—"
                    : profile.experience}
                </span>
                <span className="profile-side-stat-label">Years Exp.</span>
              </div>
              <div className="profile-side-stat">
                <span className="profile-side-stat-value">
                  {skills.length}
                </span>
                <span className="profile-side-stat-label">Skills</span>
              </div>
            </div>

            <div className="profile-side-section">
              <div className="profile-side-section-title">
                <Phone size={14} /> Contact
              </div>
              <p className="profile-side-text">
                {profile.phone || "Phone not set"}
              </p>
            </div>

            <div className="profile-side-section">
              <div className="profile-side-section-title">
                <UserRound size={14} /> About
              </div>
              <p className="profile-side-text profile-side-about">
                {profile.description || "No description added yet."}
              </p>
            </div>

            <div className="profile-side-section">
              <div className="profile-side-section-title">
                <Wrench size={14} /> Skills
              </div>
              {skills.length === 0 ? (
                <p className="profile-side-text">
                  No skills added yet. Go to "My Skills" to add some.
                </p>
              ) : (
                <div className="profile-side-skills">
                  {skills.map((s) => (
                    <span className="profile-side-skill" key={s}>
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default MechanicProfile;