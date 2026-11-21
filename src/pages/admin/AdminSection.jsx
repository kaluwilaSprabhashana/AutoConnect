
function AdminSection({ title, description, message }) {
  return (
    <div>
      <div className="admin-topbar">
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <span className="admin-badge">Admin</span>
      </div>

      <div className="admin-section-box">
        <h2>{title}</h2>
        <p>{message}</p>
        <div className="admin-empty">
          <span>📋</span>
          <h3>No data connected yet</h3>
          <p>
            This section is ready for Firebase integration.
            The records will appear here after connecting
            the Firestore collection.
          </p>
        </div>
      </div>
    </div>
  );
}

export default AdminSection;
