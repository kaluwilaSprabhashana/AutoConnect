
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db, auth } from "../../firebase/config";
import {
  Search,
  User,
  CarFront,
  CalendarCheck,
  LifeBuoy,
  Save,
  X,
} from "lucide-react";
import "./ManageUsers.css";

function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [emergencies, setEmergencies] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    location: "",
    bio: "",
  });

  // Load all user profiles
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const list = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setUsers(list);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Unable to load users. Check Firestore permissions.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Select a user and load their profile
  const selectedUser = users.find((u) => u.id === selectedId);

  useEffect(() => {
    if (!selectedUser) return;

    setForm({
      name: selectedUser.name || "",
      phone: selectedUser.phone || "",
      location: selectedUser.location || "",
      bio: selectedUser.bio || "",
    });

    setMessage("");
    setError("");
  }, [selectedId, users]);

  // Load selected user's vehicles, bookings and emergencies
  useEffect(() => {
    if (!selectedId) {
      setVehicles([]);
      setBookings([]);
      setEmergencies([]);
      return;
    }

    const vehicleQuery = query(
      collection(db, "vehicles"),
      where("ownerId", "==", selectedId)
    );

    const bookingQuery = query(
      collection(db, "bookings"),
      where("ownerId", "==", selectedId)
    );

    const emergencyQuery = query(
      collection(db, "emergencyRequests"),
      where("ownerId", "==", selectedId)
    );

    const unsubVehicles = onSnapshot(vehicleQuery, (snapshot) => {
      setVehicles(
        snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
      );
    });

    const unsubBookings = onSnapshot(bookingQuery, (snapshot) => {
      setBookings(
        snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
      );
    });

    const unsubEmergencies = onSnapshot(emergencyQuery, (snapshot) => {
      setEmergencies(
        snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
      );
    });

    return () => {
      unsubVehicles();
      unsubBookings();
      unsubEmergencies();
    };
  }, [selectedId]);

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase().trim();

    return users.filter((user) =>
      [
        user.name,
        user.email,
        user.phone,
        user.location,
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      )
    );
  }, [users, search]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!selectedId) return;

    setSaving(true);
    setMessage("");
    setError("");

    try {
      await updateDoc(doc(db, "users", selectedId), {
        name: form.name.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        bio: form.bio.trim(),
        updatedAt: serverTimestamp(),
      });

      setMessage("User profile updated successfully.");
    } catch (err) {
      console.error("Update user error:", err);
      setError("Unable to update user. Check your permissions.");
    } finally {
      setSaving(false);
    }
  };

const handleToggleStatus = async () => {
  if (!selectedUser) return;

  const currentStatus = selectedUser.accountStatus || "active";
  const newStatus =
    currentStatus === "active" ? "disabled" : "active";

  if (selectedUser.id === auth.currentUser?.uid) {
    setError("You cannot disable your own account.");
    return;
  }

  try {
    setError("");
    setMessage("");

    await updateDoc(doc(db, "users", selectedUser.id), {
      accountStatus: newStatus,
      updatedAt: serverTimestamp(),
    });

    setMessage(
      newStatus === "active"
        ? "Account activated successfully."
        : "Account disabled successfully."
    );
  } catch (err) {
    console.error(err);
    setError("Unable to update account status.");
  }
};

  return (
    <div className="manage-users-page">
      <div className="manage-users-heading">
        <div>
          <h1>Manage Users</h1>
          <p>View and manage registered AutoConnect users.</p>
        </div>

        <div className="user-total">
          <User size={18} />
          {users.length} Registered Users
        </div>
      </div>

      {error && <p className="users-error">{error}</p>}

      <div className="users-layout">
        {/* User list */}
        <section className="users-list-panel">
          <h2>Registered Users</h2>

          <div className="users-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search name, email or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p>Loading users...</p>
          ) : filteredUsers.length === 0 ? (
            <p className="users-empty">No users found.</p>
          ) : (
            <div className="users-list">
              {filteredUsers.map((user) => (
                <button
                  type="button"
                  key={user.id}
                  className={`user-list-item ${
                    selectedId === user.id ? "selected" : ""
                  }`}
                  onClick={() => setSelectedId(user.id)}
                >
                  <div className="user-avatar">
                    {(user.name || "U").charAt(0).toUpperCase()}
                  </div>

                  <div className="user-list-info">
                    <strong>{user.name || "Unnamed User"}</strong>
                    <span>{user.email || "No email"}</span>
                    <small>{user.role || "User"}</small>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Selected user details */}
        <section className="user-details-panel">
          {!selectedUser ? (
            <div className="users-empty">
              <User size={35} />
              <h3>Select a user</h3>
              <p>Select a user from the list to view their details.</p>
            </div>
          ) : (
            <>
              <div className="user-details-heading">
                <div>
                  <h2>User Details</h2>
                  <p>{selectedUser.email}</p>
                </div>

                <div className="user-account-status">
                  <span>
                    Account Status:
                    <strong
                      className={
                        (selectedUser.accountStatus || "active") === "active"
                          ? "status-active"
                          : "status-disabled"
                      }
                    >
                      {(selectedUser.accountStatus || "active").toUpperCase()}
                    </strong>
                  </span>

                  <button
                    type="button"
                    className={
                      (selectedUser.accountStatus || "active") === "active"
                        ? "disable-account-btn"
                        : "activate-account-btn"
                    }
                    onClick={handleToggleStatus}
                  >
                    {(selectedUser.accountStatus || "active") === "active"
                      ? "Disable Account"
                      : "Activate Account"}
                  </button>
                </div>                

                <button
                  type="button"
                  className="users-close"
                  onClick={() => setSelectedId("")}
                  aria-label="Close user details"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSave} className="user-edit-form">
                <label>Full Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />

                <label>Phone Number</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                />

                <label>Location</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                />

                <label>Bio</label>
                <textarea
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                  rows={3}
                />

                {message && (
                  <p className="users-success">{message}</p>
                )}

                {error && (
                  <p className="users-error">{error}</p>
                )}

                <button
                  type="submit"
                  className="users-save-btn"
                  disabled={saving}
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </form>

              <div className="user-activity">
                <h3>User Activity</h3>

                <div className="user-activity-grid">
                  <div>
                    <CarFront />
                    <strong>{vehicles.length}</strong>
                    <span>Vehicles</span>
                  </div>

                  <div>
                    <CalendarCheck />
                    <strong>{bookings.length}</strong>
                    <span>Bookings</span>
                  </div>

                  <div>
                    <LifeBuoy />
                    <strong>{emergencies.length}</strong>
                    <span>Emergency Requests</span>
                  </div>
                </div>

                <h3>Registered Vehicles</h3>
                {vehicles.length === 0 ? (
                  <p>No vehicles registered.</p>
                ) : (
                  vehicles.map((vehicle) => (
                    <div className="user-record" key={vehicle.id}>
                      <strong>
                        {vehicle.manufacturer} {vehicle.model}
                      </strong>
                      <span>
                        {vehicle.registrationNumber || "No registration"}
                      </span>
                    </div>
                  ))
                )}

                <h3>Service Bookings</h3>
                {bookings.length === 0 ? (
                  <p>No bookings found.</p>
                ) : (
                  bookings.map((booking) => (
                    <div className="user-record" key={booking.id}>
                      <strong>
                        {booking.serviceName || "Service Booking"}
                      </strong>
                      <span>
                        Status: {booking.status || "Pending"}
                      </span>
                    </div>
                  ))
                )}

                <h3>Emergency Requests</h3>
                {emergencies.length === 0 ? (
                  <p>No emergency requests found.</p>
                ) : (
                  emergencies.map((request) => (
                    <div className="user-record" key={request.id}>
                      <strong>
                        {request.problem || "Emergency Request"}
                      </strong>
                      <span>
                        {request.location || "Unknown location"} ·{" "}
                        {request.status || "Pending"}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default ManageUsers;

