import { useState } from "react";
import { auth, db } from "../../firebase/config";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import "./MechanicProfile.css";

function MechanicProfile() {
  const [profile, setProfile] = useState({
    fullName: "",
    phone: "",
    experience: "",
    description: "",
    location: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setProfile({
      ...profile,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
  e.preventDefault();

  try {
    const user = auth.currentUser;

    if (!user) {
      alert("Please log in first.");
      return;
    }

    await setDoc(doc(db, "mechanics", user.uid), {
      userId: user.uid,
      fullName: profile.fullName,
      phone: profile.phone,
      experience: Number(profile.experience),
      description: profile.description,
      location: profile.location,
      updatedAt: serverTimestamp(),
    }, { merge: true });

    alert("Mechanic profile saved successfully!");
  } catch (error) {
    console.error("Profile save error:", error);
    alert("Failed to save profile. Please try again.");
  }
};
  return (
    <div className="mechanic-profile">
      <div className="profile-heading">
        <h2>My Profile</h2>
        <p>Manage your personal and professional information.</p>
      </div>

      <form className="mechanic-profile-form" onSubmit={handleSubmit}>
        <div className="profile-form-group">
          <label>Full Name</label>
          <input
            type="text"
            name="fullName"
            value={profile.fullName}
            onChange={handleChange}
            placeholder="Enter your full name"
            required
          />
        </div>

        <div className="profile-form-group">
          <label>Phone Number</label>
          <input
            type="tel"
            name="phone"
            value={profile.phone}
            onChange={handleChange}
            placeholder="Enter your phone number"
            required
          />
        </div>

        <div className="profile-form-group">
          <label>Years of Experience</label>
          <input
            type="number"
            name="experience"
            value={profile.experience}
            onChange={handleChange}
            placeholder="e.g. 5"
            min="0"
            required
          />
        </div>

        <div className="profile-form-group">
          <label>Service Location</label>
          <input
            type="text"
            name="location"
            value={profile.location}
            onChange={handleChange}
            placeholder="Enter your service location"
            required
          />
        </div>

        <div className="profile-form-group">
          <label>Professional Description</label>
          <textarea
            name="description"
            value={profile.description}
            onChange={handleChange}
            placeholder="Tell customers about your experience and services..."
            rows="5"
            required
          />
        </div>

        <button type="submit" className="profile-save-button">
          Save Profile
        </button>
      </form>
    </div>
  );
}

export default MechanicProfile;