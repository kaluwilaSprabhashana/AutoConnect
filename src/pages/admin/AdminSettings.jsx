import { useEffect, useState } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { sendPasswordResetEmail } from "firebase/auth";
import { Save, ShieldCheck, KeyRound } from "lucide-react";
import { auth, db } from "../../firebase/config";
import "./AdminModules.css";

const DEFAULT_SETTINGS = {
  platformName: "AutoConnect",
  supportEmail: "support@autoconnect.lk",
  supportPhone: "+94 11 234 5678",
  commissionRate: 10,
  emergencyRadiusKm: 25,
  autoApproveMechanics: false,
  autoApproveCompanies: false,
  maintenanceMode: false,
};

function AdminSettings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getDoc(doc(db, "settings", "platform"))
      .then((snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...snap.data() });
        }
      })
      .catch((err) => {
        console.error(err);
        setError("Unable to load settings.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await setDoc(
        doc(db, "settings", "platform"),
        {
          ...settings,
          commissionRate: Number(settings.commissionRate),
          emergencyRadiusKm: Number(settings.emergencyRadiusKm),
          updatedBy: auth.currentUser?.uid || null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setMessage("Platform settings saved successfully.");
    } catch (err) {
      console.error(err);
      setError("Failed to save settings. Check Firestore rules.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    const email = auth.currentUser?.email;
    if (!email) {
      setError("No admin email found in current session.");
      return;
    }
    setError("");
    setMessage("");
    try {
      await sendPasswordResetEmail(auth, email);
      setMessage(`Password reset link sent to ${email}.`);
    } catch (err) {
      console.error(err);
      setError("Failed to send password reset email.");
    }
  };

  if (loading) return <p>Loading settings...</p>;

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Settings</h1>
          <p>Configure platform parameters, verification policies, and administrator security.</p>
        </div>
      </div>

      {message && <div className="adm-alert adm-alert-success">{message}</div>}
      {error && <div className="adm-alert adm-alert-error">{error}</div>}

      <div className="adm-report-grid">
        <form className="adm-panel" onSubmit={handleSave}>
          <h2>Platform Configuration</h2>

          <div className="adm-field">
            <label>Platform Name</label>
            <input
              value={settings.platformName}
              onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
              required
            />
          </div>

          <div className="adm-field">
            <label>Support Email</label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              required
            />
          </div>

          <div className="adm-field">
            <label>Support Phone</label>
            <input
              value={settings.supportPhone}
              onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
            />
          </div>

          <div className="adm-info-grid">
            <div className="adm-field" style={{ marginBottom: 0 }}>
              <label>Platform Commission (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.commissionRate}
                onChange={(e) => setSettings({ ...settings, commissionRate: e.target.value })}
              />
            </div>

            <div className="adm-field" style={{ marginBottom: 0 }}>
              <label>Emergency Dispatch Radius (km)</label>
              <input
                type="number"
                min="1"
                max="500"
                value={settings.emergencyRadiusKm}
                onChange={(e) => setSettings({ ...settings, emergencyRadiusKm: e.target.value })}
              />
            </div>
          </div>

          <h3>Approval & System Policies</h3>

          <label className="adm-toggle-row">
            <div>
              <strong>Auto-Approve Mechanics</strong>
              <span>Skip manual verification for newly registered mechanics.</span>
            </div>
            <input
              type="checkbox"
              checked={settings.autoApproveMechanics}
              onChange={(e) =>
                setSettings({ ...settings, autoApproveMechanics: e.target.checked })
              }
            />
          </label>

          <label className="adm-toggle-row">
            <div>
              <strong>Auto-Approve Service Companies</strong>
              <span>Skip manual verification for newly registered service stations.</span>
            </div>
            <input
              type="checkbox"
              checked={settings.autoApproveCompanies}
              onChange={(e) =>
                setSettings({ ...settings, autoApproveCompanies: e.target.checked })
              }
            />
          </label>

          <label className="adm-toggle-row">
            <div>
              <strong>Maintenance Mode</strong>
              <span>Flag the platform as temporarily under maintenance.</span>
            </div>
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
            />
          </label>

          <div className="adm-actions">
            <button type="submit" className="adm-btn adm-btn-gold" disabled={saving}>
              <Save size={16} /> {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>

        <section className="adm-panel" style={{ height: "fit-content" }}>
          <h2>Administrator Security</h2>
          <div className="adm-info-box" style={{ marginBottom: 16 }}>
            <label>Signed-in Admin Email</label>
            <strong>{auth.currentUser?.email || "Not detected"}</strong>
          </div>

          <div className="adm-info-box" style={{ marginBottom: 18 }}>
            <label>Role Verification</label>
            <strong style={{ display: "flex", alignItems: "center", gap: 6, color: "#42c98a" }}>
              <ShieldCheck size={16} /> Administrator Access Active
            </strong>
          </div>

          <p style={{ fontSize: 13, color: "#aab7c4", marginBottom: 14 }}>
            Need to change your administrator password? Send a secure Firebase password reset link
            directly to your admin email address.
          </p>

          <button type="button" className="adm-btn adm-btn-outline" onClick={handlePasswordReset}>
            <KeyRound size={16} /> Send Password Reset Email
          </button>
        </section>
      </div>
    </div>
  );
}

export default AdminSettings;