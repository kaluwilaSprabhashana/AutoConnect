import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import {
  Users,
  CarFront,
  CalendarCheck,
  LifeBuoy,
  Download,
  FileText,
  CreditCard,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { db } from "../../firebase/config";
import "./AdminModules.css";

const ROLE_COLORS = ["#6f9fd8", "#e0a526", "#42c98a", "#e8753e"];
const PROBLEM_COLORS = ["#e8753e", "#e0a526", "#6f9fd8", "#42c98a", "#a78bfa", "#38bdf8", "#f472b6"];

function toDate(value) {
  if (!value) return null;
  if (typeof value?.toDate === "function") return value.toDate();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function filterByRange(items, range) {
  if (range === "all") return items;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 180;
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return items.filter((item) => {
    const dt = toDate(item.createdAt);
    return dt ? dt.getTime() >= cutoff : false;
  });
}

function downloadCsv(filename, headers, rows) {
  const csv = [headers, ...rows]
    .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="adm-tooltip">
      {label && <div className="adm-tooltip-label">{label}</div>}
      {payload.map((entry, idx) => (
        <div className="adm-tooltip-row" key={idx}>
          <span style={{ color: entry.color || "#e0a526" }}>{entry.name}</span>
          <strong style={{ color: "#ffffff" }}>{entry.value}</strong>
        </div>
      ))}
    </div>
  );
}

function AdminReports() {
  const [users, setUsers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [emergencies, setEmergencies] = useState([]);
  const [stations, setStations] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [range, setRange] = useState("all");
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    const unsubs = [
      onSnapshot(collection(db, "users"), (s) =>
        setUsers(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      ),
      onSnapshot(collection(db, "vehicles"), (s) =>
        setVehicles(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      ),
      onSnapshot(collection(db, "bookings"), (s) =>
        setBookings(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      ),
      onSnapshot(collection(db, "emergencyRequests"), (s) =>
        setEmergencies(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      ),
      onSnapshot(collection(db, "serviceStations"), (s) =>
        setStations(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      ),
      onSnapshot(collection(db, "transactions"), (s) =>
        setTransactions(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const filteredUsers = useMemo(() => filterByRange(users, range), [users, range]);
  const filteredVehicles = useMemo(() => filterByRange(vehicles, range), [vehicles, range]);
  const filteredBookings = useMemo(() => filterByRange(bookings, range), [bookings, range]);
  const filteredEmergencies = useMemo(
    () => filterByRange(emergencies, range),
    [emergencies, range]
  );
  const filteredTransactions = useMemo(
    () => filterByRange(transactions, range),
    [transactions, range]
  );

  // 1. 6-Month Activity Trend (Area Chart)
  const monthlyTrend = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        month: d.toLocaleString("en-US", { month: "short", year: "2-digit" }),
        Users: 0,
        Bookings: 0,
        Emergencies: 0,
      });
    }

    const bucketMap = Object.fromEntries(months.map((m) => [m.key, m]));
    const increment = (list, field) => {
      list.forEach((item) => {
        const dt = toDate(item.createdAt);
        if (!dt) return;
        const key = `${dt.getFullYear()}-${dt.getMonth()}`;
        if (bucketMap[key]) bucketMap[key][field] += 1;
      });
    };

    increment(users, "Users");
    increment(bookings, "Bookings");
    increment(emergencies, "Emergencies");
    return months;
  }, [users, bookings, emergencies]);

  // 2. Users by Role (Donut Chart)
  const roleData = useMemo(
    () => [
      { name: "Owners", value: filteredUsers.filter((u) => u.role === "owner").length },
      { name: "Mechanics", value: filteredUsers.filter((u) => u.role === "mechanic").length },
      {
        name: "Companies",
        value: filteredUsers.filter((u) => u.role === "company" || u.role === "station").length,
      },
      { name: "Admins", value: filteredUsers.filter((u) => u.role === "admin").length },
    ],
    [filteredUsers]
  );

  // 3. Bookings & Emergencies Status Comparison (Bar Chart)
  const statusChartData = useMemo(() => {
    const countStatus = (list, target) =>
      list.filter((i) => (i.status || "pending").toLowerCase() === target).length;

    return [
      {
        status: "Pending",
        Bookings: countStatus(filteredBookings, "pending"),
        Emergencies: countStatus(filteredEmergencies, "pending"),
      },
      {
        status: "Active / Confirmed",
        Bookings: countStatus(filteredBookings, "confirmed"),
        Emergencies:
          countStatus(filteredEmergencies, "accepted") +
          countStatus(filteredEmergencies, "in-progress"),
      },
      {
        status: "Completed",
        Bookings: countStatus(filteredBookings, "completed"),
        Emergencies: countStatus(filteredEmergencies, "completed"),
      },
      {
        status: "Cancelled",
        Bookings: countStatus(filteredBookings, "cancelled"),
        Emergencies: countStatus(filteredEmergencies, "cancelled"),
      },
    ];
  }, [filteredBookings, filteredEmergencies]);

  // 4. Top Emergency Problem Types (Horizontal Bar Chart)
  const emergencyTypesData = useMemo(() => {
    const map = {};
    filteredEmergencies.forEach((e) => {
      const label = e.problem || "Other";
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map)
      .map(([problem, count]) => ({ problem, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [filteredEmergencies]);

  const paidRevenue = useMemo(
    () =>
      filteredTransactions
        .filter((t) => (t.status || "").toLowerCase() === "paid")
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [filteredTransactions]
  );

  const totalListedServices = useMemo(
    () => stations.reduce((sum, s) => sum + (s.services?.length || 0), 0),
    [stations]
  );

  const rangeLabel =
    range === "7d"
      ? "Last 7 Days"
      : range === "30d"
      ? "Last 30 Days"
      : range === "6m"
      ? "Last 6 Months"
      : "All Time";

  // ============================================
  // PDF REPORT GENERATOR (jsPDF + autoTable)
  // ============================================
  const handleDownloadPdf = () => {
    setExportingPdf(true);
    try {
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const generatedAt = new Date().toLocaleString();

      // Header Banner
      pdf.setFillColor(16, 24, 32);
      pdf.rect(0, 0, pageWidth, 34, "F");
      pdf.setFillColor(224, 165, 38);
      pdf.rect(0, 34, pageWidth, 2, "F");

      pdf.setTextColor(224, 165, 38);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(18);
      pdf.text("AutoConnect", 14, 15);

      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(12);
      pdf.text("Platform Analytics & Operations Report", 14, 24);

      pdf.setTextColor(170, 183, 196);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text(`Period: ${rangeLabel}`, pageWidth - 14, 15, { align: "right" });
      pdf.text(`Generated: ${generatedAt}`, pageWidth - 14, 22, { align: "right" });

      // Section 1: Executive Summary
      pdf.setTextColor(16, 24, 32);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.text("1. Executive Summary", 14, 46);

      const completedBookings = filteredBookings.filter(
        (b) => (b.status || "").toLowerCase() === "completed"
      ).length;
      const resolvedEmergencies = filteredEmergencies.filter(
        (e) => (e.status || "").toLowerCase() === "completed"
      ).length;

      autoTable(pdf, {
        startY: 50,
        head: [["Metric", "Count / Value", "Notes"]],
        body: [
          ["Registered Users", filteredUsers.length, `${filteredUsers.filter((u) => u.accountStatus === "disabled").length} disabled`],
          ["Registered Vehicles", filteredVehicles.length, `${totalListedServices} station services listed`],
          ["Service Bookings", filteredBookings.length, `${completedBookings} completed`],
          ["Emergency Requests", filteredEmergencies.length, `${resolvedEmergencies} resolved`],
          ["Paid Revenue", `Rs. ${paidRevenue.toLocaleString()}`, `${filteredTransactions.length} transaction records`],
        ],
        headStyles: { fillColor: [28, 39, 50], textColor: [224, 165, 38] },
        alternateRowStyles: { fillColor: [245, 247, 250] },
        styles: { fontSize: 9, cellPadding: 3 },
      });

      // Section 2: Users by Role
      let nextY = pdf.lastAutoTable.finalY + 10;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.text("2. User Breakdown by Role", 14, nextY);

      autoTable(pdf, {
        startY: nextY + 4,
        head: [["Role", "Users", "Share"]],
        body: roleData.map((r) => [
          r.name,
          r.value,
          filteredUsers.length ? `${Math.round((r.value / filteredUsers.length) * 100)}%` : "0%",
        ]),
        headStyles: { fillColor: [28, 39, 50], textColor: [224, 165, 38] },
        styles: { fontSize: 9, cellPadding: 3 },
      });

      // Section 3: Recent Service Bookings
      nextY = pdf.lastAutoTable.finalY + 10;
      if (nextY > 240) {
        pdf.addPage();
        nextY = 20;
      }
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.text("3. Service Bookings Summary (Latest 20)", 14, nextY);

      autoTable(pdf, {
        startY: nextY + 4,
        head: [["Service", "Provider", "Vehicle", "Date", "Status"]],
        body:
          filteredBookings.length === 0
            ? [["No bookings in this period", "-", "-", "-", "-"]]
            : filteredBookings.slice(0, 20).map((b) => [
                b.serviceName || "Service",
                b.providerName || "—",
                b.vehicleLabel || "—",
                b.requestedDate || b.bookingDate || "—",
                b.status || "Pending",
              ]),
        headStyles: { fillColor: [28, 39, 50], textColor: [224, 165, 38] },
        styles: { fontSize: 8.5, cellPadding: 2.5 },
      });

      // Section 4: Recent Emergency Requests
      nextY = pdf.lastAutoTable.finalY + 10;
      if (nextY > 240) {
        pdf.addPage();
        nextY = 20;
      }
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.text("4. Emergency Requests Summary (Latest 20)", 14, nextY);

      autoTable(pdf, {
        startY: nextY + 4,
        head: [["Problem", "Owner", "Location", "Urgency", "Status", "Responder"]],
        body:
          filteredEmergencies.length === 0
            ? [["No emergencies in this period", "-", "-", "-", "-", "-"]]
            : filteredEmergencies.slice(0, 20).map((e) => [
                e.problem || "Emergency",
                e.ownerName || "—",
                e.location || "—",
                (e.urgency || "medium").toUpperCase(),
                (e.status || "pending").toUpperCase(),
                e.mechanicName || e.stationName || "Unassigned",
              ]),
        headStyles: { fillColor: [28, 39, 50], textColor: [224, 165, 38] },
        styles: { fontSize: 8.5, cellPadding: 2.5 },
      });

      // Footer Page Numbers
      const totalPages = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(120, 130, 145);
        pdf.text(
          `AutoConnect Admin Report · Page ${i} of ${totalPages}`,
          pageWidth / 2,
          pdf.internal.pageSize.getHeight() - 8,
          { align: "center" }
        );
      }

      pdf.save(`autoconnect-report-${range}-${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error("PDF export failed:", err);
      alert("Unable to generate PDF report.");
    } finally {
      setExportingPdf(false);
    }
  };

  // ============================================
  // CSV EXPORTS
  // ============================================
  const exportSummaryCsv = () => {
    downloadCsv(
      `autoconnect-summary-${range}-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Metric", "Value", "Period"],
      [
        ["Total Users", filteredUsers.length, rangeLabel],
        ["Vehicle Owners", roleData[0].value, rangeLabel],
        ["Mechanics", roleData[1].value, rangeLabel],
        ["Service Companies", roleData[2].value, rangeLabel],
        ["Registered Vehicles", filteredVehicles.length, rangeLabel],
        ["Listed Station Services", totalListedServices, rangeLabel],
        ["Total Bookings", filteredBookings.length, rangeLabel],
        ["Total Emergency Requests", filteredEmergencies.length, rangeLabel],
        ["Paid Revenue (Rs.)", paidRevenue, rangeLabel],
      ]
    );
  };

  const exportUsersCsv = () => {
    downloadCsv(
      `autoconnect-users-${range}.csv`,
      ["ID", "Name", "Email", "Phone", "Role", "Account Status", "Verification"],
      filteredUsers.map((u) => [
        u.id,
        u.name,
        u.email,
        u.phone,
        u.role,
        u.accountStatus || "active",
        u.verificationStatus || "n/a",
      ])
    );
  };

  const exportBookingsCsv = () => {
    downloadCsv(
      `autoconnect-bookings-${range}.csv`,
      ["ID", "Service", "Provider", "Vehicle", "Date", "Time", "Status"],
      filteredBookings.map((b) => [
        b.id,
        b.serviceName,
        b.providerName,
        b.vehicleLabel,
        b.requestedDate || b.bookingDate || "",
        b.requestedTime || b.bookingTime || "",
        b.status || "Pending",
      ])
    );
  };

  const exportEmergenciesCsv = () => {
    downloadCsv(
      `autoconnect-emergencies-${range}.csv`,
      ["ID", "Problem", "Owner", "Phone", "Location", "Urgency", "Status", "Responder"],
      filteredEmergencies.map((e) => [
        e.id,
        e.problem,
        e.ownerName,
        e.phone,
        e.location,
        e.urgency,
        e.status,
        e.mechanicName || e.stationName || "Unassigned",
      ])
    );
  };

  const hasRoles = roleData.some((r) => r.value > 0);

  return (
    <div className="adm-page">
      <div className="adm-header">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Interactive insights across AutoConnect users, bookings, emergencies, and revenue.</p>
        </div>

        <div className="adm-header-actions">
          <button
            type="button"
            className="adm-btn adm-btn-gold"
            onClick={handleDownloadPdf}
            disabled={exportingPdf}
          >
            <FileText size={16} />
            {exportingPdf ? "Generating PDF..." : "Download Full PDF"}
          </button>
        </div>
      </div>

      {/* Timeframe & CSV Export Bar */}
      <div className="adm-export-bar">
        <div className="adm-tabs">
          {[
            { id: "all", label: "All Time" },
            { id: "6m", label: "Last 6 Months" },
            { id: "30d", label: "Last 30 Days" },
            { id: "7d", label: "Last 7 Days" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`adm-tab ${range === item.id ? "active" : ""}`}
              onClick={() => setRange(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="adm-export-group">
          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={exportSummaryCsv}>
            <Download size={14} /> Summary CSV
          </button>
          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={exportUsersCsv}>
            <Download size={14} /> Users CSV
          </button>
          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={exportBookingsCsv}>
            <Download size={14} /> Bookings CSV
          </button>
          <button type="button" className="adm-btn adm-btn-outline adm-btn-sm" onClick={exportEmergenciesCsv}>
            <Download size={14} /> Emergencies CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="adm-stats">
        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Users</span><Users size={17} /></div>
          <strong>{filteredUsers.length}</strong>
          <small>{filteredUsers.filter((u) => u.accountStatus === "disabled").length} disabled</small>
        </div>

        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Vehicles</span><CarFront size={17} /></div>
          <strong>{filteredVehicles.length}</strong>
          <small>{totalListedServices} services active</small>
        </div>

        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Bookings</span><CalendarCheck size={17} /></div>
          <strong>{filteredBookings.length}</strong>
          <small>
            {filteredBookings.filter((b) => (b.status || "").toLowerCase() === "completed").length} completed
          </small>
        </div>

        <div className="adm-stat-card">
          <div className="adm-stat-top"><span>Paid Revenue</span><CreditCard size={17} /></div>
          <strong>Rs. {paidRevenue.toLocaleString()}</strong>
          <small>{filteredEmergencies.length} emergency requests</small>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="adm-report-grid">
        {/* Chart 1: 6-Month Activity Trend */}
        <section className="adm-chart-panel adm-chart-full">
          <div className="adm-chart-head">
            <div>
              <h2>6-Month Platform Activity Trend</h2>
              <p>Monthly growth of new users, service bookings, and roadside emergencies.</p>
            </div>
          </div>

          <div className="adm-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6f9fd8" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#6f9fd8" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradBookings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#e0a526" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#e0a526" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradEmergencies" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#e8753e" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#e8753e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2b3948" />
                <XAxis dataKey="month" stroke="#91a0ae" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#91a0ae" fontSize={12} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="Users" stroke="#6f9fd8" strokeWidth={2.5} fill="url(#gradUsers)" />
                <Area type="monotone" dataKey="Bookings" stroke="#e0a526" strokeWidth={2.5} fill="url(#gradBookings)" />
                <Area type="monotone" dataKey="Emergencies" stroke="#e8753e" strokeWidth={2.5} fill="url(#gradEmergencies)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 2: Users by Role (Donut) */}
        <section className="adm-chart-panel">
          <div className="adm-chart-head">
            <div>
              <h2>Users by Account Role</h2>
              <p>Distribution across owners, mechanics, companies, and admins.</p>
            </div>
          </div>

          {!hasRoles ? (
            <div className="adm-chart-empty">No user records in this period.</div>
          ) : (
            <>
              <div className="adm-chart-box" style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={roleData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={95}
                      paddingAngle={4}
                      stroke="#1c2732"
                      strokeWidth={2}
                    >
                      {roleData.map((entry, index) => (
                        <Cell key={entry.name} fill={ROLE_COLORS[index % ROLE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="adm-legend-pills">
                {roleData.map((r, idx) => (
                  <span className="adm-legend-pill" key={r.name}>
                    <span
                      className="adm-legend-dot"
                      style={{ background: ROLE_COLORS[idx % ROLE_COLORS.length] }}
                    />
                    {r.name}: <strong>{r.value}</strong>
                  </span>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Chart 3: Bookings vs Emergencies by Status */}
        <section className="adm-chart-panel">
          <div className="adm-chart-head">
            <div>
              <h2>Bookings vs. Emergencies by Status</h2>
              <p>Side-by-side status breakdown for {rangeLabel.toLowerCase()}.</p>
            </div>
          </div>

          <div className="adm-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2b3948" />
                <XAxis dataKey="status" stroke="#91a0ae" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#91a0ae" fontSize={12} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Bookings" fill="#e0a526" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Emergencies" fill="#e8753e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 4: Top Emergency Breakdown Categories */}
        <section className="adm-chart-panel adm-chart-full">
          <div className="adm-chart-head">
            <div>
              <h2>Top Roadside Emergency Categories</h2>
              <p>Most frequent vehicle problems reported by drivers.</p>
            </div>
            <LifeBuoy size={18} color="#e0a526" />
          </div>

          {emergencyTypesData.length === 0 ? (
            <div className="adm-chart-empty">No emergency requests recorded in this period.</div>
          ) : (
            <div className="adm-chart-box" style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={emergencyTypesData}
                  layout="vertical"
                  margin={{ top: 5, right: 24, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#2b3948" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} stroke="#91a0ae" fontSize={12} />
                  <YAxis type="category" dataKey="problem" width={135} stroke="#c5d0da" fontSize={12} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="count" name="Requests" radius={[0, 6, 6, 0]} barSize={22}>
                    {emergencyTypesData.map((entry, idx) => (
                      <Cell key={entry.problem} fill={PROBLEM_COLORS[idx % PROBLEM_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminReports;