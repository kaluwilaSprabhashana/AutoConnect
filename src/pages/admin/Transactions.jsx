import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import {
  Search,
  CreditCard,
  CheckCircle,
  Clock,
  Download,
  Plus,
  X,
} from "lucide-react";
import { db } from "../../firebase/config";
import "./AdminModules.css";

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [commissionRate, setCommissionRate] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    ownerName: "",
    providerName: "",
    serviceName: "",
    amount: "",
    paymentMethod: "Card",
    status: "paid",
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubTx = onSnapshot(
      collection(db, "transactions"),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
          );
        setTransactions(list);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setError("Unable to load transactions.");
        setLoading(false);
      }
    );

    const unsubSettings = onSnapshot(doc(db, "settings", "platform"), (snap) => {
      if (snap.exists() && snap.data().commissionRate !== undefined) {
        setCommissionRate(Number(snap.data().commissionRate));
      }
    });

    return () => {
      unsubTx();
      unsubSettings();
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return transactions.filter((t) => {
      const status = (t.status || "pending").toLowerCase();
      const matchStatus = statusFilter === "all" || status === statusFilter;
      const matchTerm =
        !term ||
        [t.id, t.ownerName, t.providerName, t.serviceName, t.paymentMethod].some((v) =>
          String(v || "").toLowerCase().includes(term)
        );
      return matchStatus && matchTerm;
    });
  }, [transactions, search, statusFilter]);

  const paidTotal = transactions
    .filter((t) => t.status === "paid")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const pendingTotal = transactions
    .filter((t) => t.status === "pending")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const estimatedCommission = Math.round((paidTotal * commissionRate) / 100);

  const handleStatusUpdate = async (id, status) => {
    setError("");
    setMessage("");
    try {
      await updateDoc(doc(db, "transactions", id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setMessage(`Transaction updated to ${status.toUpperCase()}.`);
    } catch (err) {
      console.error(err);
      setError("Failed to update transaction.");
    }
  };

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await addDoc(collection(db, "transactions"), {
        ownerName: form.ownerName.trim(),
        providerName: form.providerName.trim(),
        serviceName: form.serviceName.trim(),
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
        status: form.status,
        createdAt: serverTimestamp(),
      });
      setShowAdd(false);
      setForm({
        ownerName: "",
        providerName: "",
        serviceName: "",
        amount: "",
        paymentMethod: "Card",
        status: "paid",
      });
      setMessage("Transaction recorded.");
    } catch (err) {
      console.error(err);
      setError("Failed to record transaction.");
    }
  };

  const exportCSV = () => {
    const headers = ["ID", "Date", "Customer", "Provider", "Service", "Method", "Amount (Rs)", "Status"];
    const rows = filtered.map((t) => [
      t.id,
      t.createdAt?.toDate?.().toISOString() || "",
      t.ownerName || "",
      t.providerName || "",
      t.serviceName || "",
      t.paymentMethod || "",
      t.amount || 0,
      t.status || "pending",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `autoconnect-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Transactions</h1>
          <p>Monitor platform payments, refunds, and commission earnings.</p>
        </div>
        <div className="adm-header-actions">
          <button type="button" className="adm-btn adm-btn-outline" onClick={exportCSV} disabled={!filtered.length}>
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="adm-btn adm-btn-gold" onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Record Transaction
          </button>
        </div>
      </div>

      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Total Records</span><CreditCard size={17} /></div>
          <strong>{transactions.length}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Paid Volume</span><CheckCircle size={17} /></div>
          <strong>Rs. {paidTotal.toLocaleString()}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Est. Commission ({commissionRate}%)</span><CreditCard size={17} /></div>
          <strong>Rs. {estimatedCommission.toLocaleString()}</strong>
        </div>
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Pending Payments</span><Clock size={17} /></div>
          <strong>Rs. {pendingTotal.toLocaleString()}</strong>
        </div>
      </div>

      <div className="adm-toolbar">
        <div className="adm-search">
          <Search size={16} />
          <input
            placeholder="Search customer, provider, service, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="adm-tabs">
          {["all", "paid", "pending", "refunded", "failed"].map((st) => (
            <button
              key={st}
              type="button"
              className={`adm-tab ${statusFilter === st ? "active" : ""}`}
              onClick={() => setStatusFilter(st)}
            >
              {st.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {message && <div className="adm-alert adm-alert-success">{message}</div>}
      {error && <div className="adm-alert adm-alert-error">{error}</div>}

      {loading ? (
        <p>Loading transactions...</p>
      ) : filtered.length === 0 ? (
        <div className="adm-empty-state">
          <CreditCard size={36} />
          <h3>No transactions recorded yet</h3>
          <p>Payment records saved to the "transactions" collection—or logged manually above—will display here.</p>
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Customer</th>
                <th>Provider</th>
                <th>Service</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td>{t.createdAt?.toDate?.().toLocaleDateString() || "—"}</td>
                  <td>{t.ownerName || "—"}</td>
                  <td>{t.providerName || "—"}</td>
                  <td>{t.serviceName || "—"}</td>
                  <td>{t.paymentMethod || "Card"}</td>
                  <td><strong>Rs. {Number(t.amount || 0).toLocaleString()}</strong></td>
                  <td>
                    <span className={`adm-badge ${t.status || "pending"}`}>
                      {t.status || "pending"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      {t.status !== "paid" && (
                        <button
                          type="button"
                          className="adm-btn adm-btn-success adm-btn-sm"
                          onClick={() => handleStatusUpdate(t.id, "paid")}
                        >
                          Mark Paid
                        </button>
                      )}
                      {t.status === "paid" && (
                        <button
                          type="button"
                          className="adm-btn adm-btn-outline adm-btn-sm"
                          onClick={() => handleStatusUpdate(t.id, "refunded")}
                        >
                          Refund
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <div className="adm-modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="adm-modal-head">
              <h2>Record Manual Transaction</h2>
              <button className="adm-icon-close" onClick={() => setShowAdd(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddTransaction}>
              <div className="adm-field">
                <label>Customer Name</label>
                <input
                  required
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>Provider (Mechanic / Station)</label>
                <input
                  required
                  value={form.providerName}
                  onChange={(e) => setForm({ ...form, providerName: e.target.value })}
                />
              </div>
              <div className="adm-field">
                <label>Service Name</label>
                <input
                  required
                  value={form.serviceName}
                  onChange={(e) => setForm({ ...form, serviceName: e.target.value })}
                />
              </div>
              <div className="adm-info-grid">
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <label>Amount (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  />
                </div>
                <div className="adm-field" style={{ marginBottom: 0 }}>
                  <label>Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  >
                    <option>Card</option>
                    <option>Cash</option>
                    <option>Bank Transfer</option>
                    <option>Online Wallet</option>
                  </select>
                </div>
              </div>
              <div className="adm-field" style={{ marginTop: 12 }}>
                <label>Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
              <div className="adm-actions">
                <button type="submit" className="adm-btn adm-btn-gold">Save Record</button>
                <button type="button" className="adm-btn adm-btn-outline" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Transactions;