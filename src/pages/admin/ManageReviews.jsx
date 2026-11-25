import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { Search, Star, Eye, EyeOff, Flag, Trash2 } from "lucide-react";
import { db } from "../../firebase/config";
import "./AdminModules.css";

function ManageReviews() {
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "reviews"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
          );
        setReviews(list);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Unable to load reviews.");
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return reviews.filter((r) => {
      const status = r.status || "published";
      const matchStatus = statusFilter === "all" || status === statusFilter;
      const matchRating = ratingFilter === "all" || Number(r.rating) === Number(ratingFilter);
      const matchTerm =
        !term ||
        [r.userName, r.providerName, r.serviceName, r.comment].some((v) =>
          String(v || "").toLowerCase().includes(term)
        );
      return matchStatus && matchRating && matchTerm;
    });
  }, [reviews, search, ratingFilter, statusFilter]);

  const setReviewStatus = async (id, status) => {
    setError("");
    setMessage("");
    try {
      await updateDoc(doc(db, "reviews", id), {
        status,
        moderatedAt: serverTimestamp(),
      });
      setMessage(`Review marked as ${status.toUpperCase()}.`);
    } catch (err) {
      console.error(err);
      setError("Failed to update review status.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this review permanently?")) return;
    try {
      await deleteDoc(doc(db, "reviews", id));
      setMessage("Review deleted.");
    } catch (err) {
      console.error(err);
      setError("Failed to delete review.");
    }
  };

  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
    : "0.0";

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Reviews</h1>
          <p>Moderate customer ratings and feedback for mechanics and service stations.</p>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Total Reviews</span><Star size={17} /></div>
          <strong>{reviews.length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Average Rating</span><Star size={17} /></div>
          <strong>{avgRating} / 5</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Flagged</span><Flag size={17} /></div>
          <strong>{reviews.filter((r) => r.status === "flagged").length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Hidden</span><EyeOff size={17} /></div>
          <strong>{reviews.filter((r) => r.status === "hidden").length}</strong>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-search">
          <Search size={16} />
          <input
            placeholder="Search reviewer, provider, service, or comment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select className="adm-select" value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)}>
          <option value="all">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>

        <select className="adm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="flagged">Flagged</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>

      {message && <div className="adm-alert adm-alert-success">{message}</div>}
      {error && <div className="adm-alert adm-alert-error">{error}</div>}

      {loading ? (
        <p>Loading reviews...</p>
      ) : filtered.length === 0 ? (
        <div className="adm-empty-state">
          <Star size={36} />
          <h3>No reviews found</h3>
          <p>Customer reviews submitted to the Firestore "reviews" collection will appear here automatically.</p>
        </div>
      ) : (
        <div className="adm-cards-grid">
          {filtered.map((r) => {
            const status = r.status || "published";
            const stars = Math.max(0, Math.min(5, Number(r.rating || 0)));
            return (
              <article className="adm-item-card" key={r.id}>
                <div className="adm-item-card-head">
                  <div>
                    <h3>{r.providerName || "Service Provider"}</h3>
                    <p style={{ fontSize: 12 }}>
                      {r.serviceName || "Service"} · by {r.userName || "Anonymous"}
                    </p>
                  </div>
                  <span className={`adm-badge ${status}`}>{status}</span>
                </div>

                <div className="adm-stars" aria-label={`${stars} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      size={16}
                      fill={n <= stars ? "#e0a526" : "transparent"}
                      stroke="#e0a526"
                    />
                  ))}
                </div>

                <p>{r.comment || "No written review."}</p>

                <small style={{ color: "#91a0ae" }}>
                  {r.createdAt?.toDate?.().toLocaleString() || "Recent"}
                </small>

                <div className="adm-actions" style={{ marginTop: "auto" }}>
                  {status !== "published" ? (
                    <button
                      type="button"
                      className="adm-btn adm-btn-success adm-btn-sm"
                      onClick={() => setReviewStatus(r.id, "published")}
                    >
                      <Eye size={14} /> Publish
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline adm-btn-sm"
                      onClick={() => setReviewStatus(r.id, "hidden")}
                    >
                      <EyeOff size={14} /> Hide
                    </button>
                  )}

                  {status !== "flagged" && (
                    <button
                      type="button"
                      className="adm-btn adm-btn-outline adm-btn-sm"
                      onClick={() => setReviewStatus(r.id, "flagged")}
                    >
                      <Flag size={14} /> Flag
                    </button>
                  )}

                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    onClick={() => handleDelete(r.id)}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ManageReviews;