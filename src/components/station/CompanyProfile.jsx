import { useEffect, useState } from "react";
import { db } from "../../firebase/config";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { Building2, Phone, MapPin, FileText, Pencil, Save, X } from "lucide-react";
import useCurrentUser from "../../hooks/useCurrentUser";
import "./CompanyProfile.css";

const EMPTY_PROFILE = {
  companyName: "",
  contactPerson: "",
  phone: "",
  address: "",
  description: "",
};

function CompanyProfile() {
  const user = useCurrentUser();
  const ready = user !== undefined;

  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [savedProfile, setSavedProfile] = useState(EMPTY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!ready || !user) {
      if (ready) setLoading(false);
      return;
    }
    
    getDoc(doc(db, "serviceStations", user.uid))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data();
          const loaded = {
            companyName: d.companyName || "",
            contactPerson: d.contactPerson || "",
            phone: d.phone || "",
            address: d.address || "",
            description: d.description || "",
          };
          setProfile(loaded);
          setSavedProfile(loaded);
        }
      })
      .finally(() => setLoading(false));
  }, [ready, user]);

  const handleChange = (e) => setProfile({ ...profile, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "serviceStations", user.uid), {
        ...profile,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      
      setSavedProfile(profile);
      setEditing(false);
      alert("Profile saved!");
    } catch (err) {
      console.error(err);
      alert("Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading profile...</p>;

  return (
    <div className="station-profile">
      <div className="profile-heading">
        <h2>Company Profile</h2>
        <p>Manage your station's public information.</p>
      </div>

      <div className="profile-layout">
        <div className="profile-main">
          {!editing ? (
            <div className="profile-view-card">
              <div className="profile-view-header">
                <div className="profile-avatar">{profile.companyName.charAt(0) || "S"}</div>
                <div className="profile-view-title">
                  <h3>{profile.companyName || "Unnamed Station"}</h3>
                  <p>{profile.contactPerson || "No contact person set"}</p>
                </div>
                <button className="profile-edit-btn" onClick={() => setEditing(true)}>
                  <Pencil size={15} /> Edit
                </button>
              </div>

              <div className="profile-view-body">
                <div className="profile-view-row"><Phone size={16} /><span>{profile.phone || "Phone not set"}</span></div>
                <div className="profile-view-row"><MapPin size={16} /><span>{profile.address || "Address not set"}</span></div>
                <div className="profile-view-description">
                  <div className="profile-view-description-label"><FileText size={16} /> About Station</div>
                  <p>{profile.description || "No description added yet."}</p>
                </div>
              </div>
            </div>
          ) : (
            <form className="profile-form" onSubmit={handleSubmit}>
              <div className="form-group"><label>Company Name</label><input name="companyName" value={profile.companyName} onChange={handleChange} required /></div>
              <div className="form-group"><label>Contact Person</label><input name="contactPerson" value={profile.contactPerson} onChange={handleChange} required /></div>
              <div className="form-group"><label>Phone Number</label><input name="phone" value={profile.phone} onChange={handleChange} required /></div>
              <div className="form-group"><label>Address</label><input name="address" value={profile.address} onChange={handleChange} required /></div>
              <div className="form-group"><label>Description</label><textarea name="description" value={profile.description} onChange={handleChange} rows="4" required /></div>
              <div className="form-actions">
                <button type="submit" className="save-btn" disabled={saving}><Save size={16} /> {saving ? "Saving..." : "Save"}</button>
                <button type="button" className="cancel-btn" onClick={() => { setProfile(savedProfile); setEditing(false); }}><X size={16} /> Cancel</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default CompanyProfile;