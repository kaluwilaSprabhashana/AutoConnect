import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { ShieldCheck, Clock, AlertTriangle } from "lucide-react";
import { db } from "../firebase/config";

function VerificationBanner({ uid, collectionName }) {
  const [providerData, setProviderData] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!uid) return;

    const unsubProvider = onSnapshot(
      doc(db, collectionName, uid),
      (snap) => {
        setProviderData(snap.exists() ? snap.data() : null);
        setLoaded(true);
      },
      (err) => {
        console.error(`Banner read error (${collectionName}):`, err);
        setLoaded(true);
      }
    );

    const unsubUser = onSnapshot(
      doc(db, "users", uid),
      (snap) => {
        setUserData(snap.exists() ? snap.data() : null);
        setLoaded(true);
      },
      (err) => console.error("Banner read error (users):", err)
    );

    return () => {
      unsubProvider();
      unsubUser();
    };
  }, [uid, collectionName]);

  if (!loaded) return null;

  const status =
    providerData?.verificationStatus ||
    userData?.verificationStatus ||
    "pending";
  const note =
    providerData?.rejectionReason ||
    userData?.rejectionReason ||
    "";

  if (status === "verified") {
    return (
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 14px",
          marginBottom: 18,
          borderRadius: 999,
          background: "rgba(66, 201, 138, 0.14)",
          border: "1px solid rgba(66, 201, 138, 0.35)",
          color: "#42C98A",
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        <ShieldCheck size={16} />
        Verified Account
      </div>
    );
  }

  if (status === "rejected") {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
          padding: "14px 18px",
          marginBottom: 20,
          borderRadius: 12,
          background: "rgba(232, 117, 62, 0.14)",
          border: "1px solid rgba(232, 117, 62, 0.45)",
          color: "#FF9C75",
        }}
      >
        <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong style={{ display: "block", fontSize: 14, color: "#FFFFFF" }}>
            Verification Rejected
          </strong>
          <p style={{ margin: "4px 0 0", fontSize: 13 }}>
            <strong>Admin Note:</strong>{" "}
            {note || "Please update your profile details for admin review."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: "14px 18px",
        marginBottom: 20,
        borderRadius: 12,
        background: "rgba(232, 182, 90, 0.14)",
        border: "1px solid rgba(232, 182, 90, 0.4)",
        color: "#F0C879",
      }}
    >
      <Clock size={20} style={{ flexShrink: 0, marginTop: 2 }} />
      <div>
        <strong style={{ display: "block", fontSize: 14, color: "#FFFFFF" }}>
          Not Verified Yet (Pending Admin Approval)
        </strong>
        <p style={{ margin: "4px 0 0", fontSize: 13 }}>
          Make sure your profile details are complete. An administrator will review and verify your account.
        </p>
      </div>
    </div>
  );
}

export default VerificationBanner;