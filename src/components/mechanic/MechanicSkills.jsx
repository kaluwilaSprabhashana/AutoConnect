import { useEffect, useState } from "react";
import { db } from "../../firebase/config";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import useCurrentUser from "../../hooks/useCurrentUser";
import "./MechanicSkills.css";

function MechanicSkills() {
  const user = useCurrentUser();
  const ready = user !== undefined;

  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState("");
  const [loading, setLoading] = useState(true);

  const availableSkills = [
    "Engine Repair",
    "Brake Repair",
    "Electrical Repair",
    "Oil Changing",
    "Tyre Repair",
    "Battery Replacement",
    "Air Conditioning Repair",
    "Transmission Repair",
    "Vehicle Inspection",
    "Suspension Repair",
  ];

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
        setSkills(snap.exists() ? snap.data().skills || [] : []);
      })
      .catch((err) => console.error("Skills load error:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  const addSkill = () => {
    if (!newSkill.trim()) return;

    if (skills.includes(newSkill.trim())) {
      alert("This skill is already added!");
      return;
    }

    setSkills([...skills, newSkill.trim()]);
    setNewSkill("");
  };

  const removeSkill = (skillToRemove) => {
    setSkills(skills.filter((skill) => skill !== skillToRemove));
  };

  const saveSkills = async () => {
    try {
      if (!user) {
        alert("Please log in first.");
        return;
      }

      await setDoc(
        doc(db, "mechanics", user.uid),
        {
          skills: skills,
          skillsUpdatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      alert("Skills saved successfully!");
    } catch (error) {
      console.error("Skills save error:", error);
      alert("Failed to save skills.");
    }
  };

  if (!ready || loading) {
    return (
      <div className="mechanic-skills">
        <div className="skills-heading">
          <h2>My Skills</h2>
          <p>Loading your skills...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mechanic-skills">
      <div className="skills-heading">
        <h2>My Skills</h2>
        <p>Add and manage your mechanical skills and specializations.</p>
      </div>

      <div className="skills-card">
        <h3>Add a Skill</h3>

        <div className="skills-input-row">
          <select
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
          >
            <option value="">Select a skill</option>
            {availableSkills.map((skill) => (
              <option key={skill} value={skill}>
                {skill}
              </option>
            ))}
          </select>

          <button onClick={addSkill} disabled={!newSkill.trim()}>
            Add Skill
          </button>
        </div>

        <h3>My Selected Skills</h3>

        <div className="skills-list">
          {skills.length === 0 ? (
            <p className="skills-empty">
              No skills added yet. Select your skills above.
            </p>
          ) : (
            skills.map((skill) => (
              <div className="skill-tag" key={skill}>
                <span>{skill}</span>
                <button onClick={() => removeSkill(skill)}>×</button>
              </div>
            ))
          )}
        </div>

        <button className="skills-save-button" onClick={saveSkills}>
          Save Skills
        </button>
      </div>
    </div>
  );
}

export default MechanicSkills;