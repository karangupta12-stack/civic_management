import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#dc2626", "#f59e0b", "#2563eb", "#7c3aed"];

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    total: 0,
    resolved: 0,
    pending: 0,
    inProgress: 0,
    rejected: 0,
  });
  const [priorityData, setPriorityData] = useState([]);
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const [statsRes, issuesRes] = await Promise.all([
          api.get("/analytics/dashboard-stats/"),
          api.get("/issues/"),
        ]);

        const dashboardStats = statsRes.data;

        setStats({
          total: dashboardStats.total_issues || 0,
          resolved: dashboardStats.resolved_issues || 0,
          pending: dashboardStats.pending_issues || 0,
          inProgress: dashboardStats.in_progress_issues || 0,
          rejected: dashboardStats.rejected_issues || 0,
        });

        setPriorityData(
          (dashboardStats.priority_counts || []).map((item) => ({
            name: formatPriorityLabel(item.priority),
            value: item.count,
          }))
        );

        setRecentIssues(issuesRes.data.slice(0, 5));
      } catch (err) {
        console.error("Error fetching admin data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  if (loading) {
    return <h2 style={{ textAlign: "center", marginTop: "50px" }}>Loading analytics...</h2>;
  }

  const barChartData = [
    { name: "Resolved", count: stats.resolved, fill: "#16a34a" },
    { name: "In Progress", count: stats.inProgress, fill: "#0284c7" },
    { name: "Open", count: stats.pending, fill: "#ea580c" },
    { name: "Rejected", count: stats.rejected, fill: "#b91c1c" },
  ];

  return (
    <div style={{ padding: "20px", backgroundColor: "#f4f7f6", minHeight: "100vh", fontFamily: "Arial" }}>
      <button
        onClick={() => navigate("/dashboard")}
        className="mb-6 flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-medium transition"
      >
        <span className="text-xl">←</span>
        Back to Dashboard
      </button>

      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          backgroundColor: "white",
          padding: "20px",
          borderRadius: "10px",
          boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
          marginBottom: "30px",
        }}
      >
        <div>
          <h1 style={{ margin: "0", color: "#2c3e50" }}>Command Center</h1>
          <p style={{ margin: "5px 0 0 0", color: "#7f8c8d" }}>City-wide issue analytics and management.</p>
        </div>
        <button
          onClick={handleLogout}
          style={{
            padding: "10px 20px",
            background: "#e74c3c",
            color: "white",
            border: "none",
            borderRadius: "5px",
            cursor: "pointer",
            fontWeight: "bold",
          }}
        >
          Logout
        </button>
      </header>

      <div style={{ display: "flex", gap: "20px", marginBottom: "30px", flexWrap: "wrap" }}>
        <StatCard title="Total Reported" value={stats.total} color="#3498db" />
        <StatCard title="Resolved" value={stats.resolved} color="#2ecc71" />
        <StatCard title="Open" value={stats.pending} color="#e67e22" />
      </div>

      <div style={{ display: "flex", gap: "20px", minHeight: "300px", marginBottom: "30px", flexWrap: "wrap" }}>
        <div style={{ flex: 2, minWidth: "320px", backgroundColor: "white", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>
          <h3 style={{ marginTop: 0 }}>Issue Status Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={barChartData}>
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip cursor={{ fill: "transparent" }} />
              <Bar dataKey="count" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={{ flex: 1, minWidth: "280px", backgroundColor: "white", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 4px rgba(0,0,0,0.05)", textAlign: "center" }}>
          <h3 style={{ marginTop: 0 }}>Issues by Priority</h3>
          {priorityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={priorityData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value">
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${entry.name}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: "250px", display: "flex", alignItems: "center", justifyContent: "center", color: "#7f8c8d" }}>
              No priority data available yet.
            </div>
          )}
        </div>
      </div>

      <div style={{ backgroundColor: "white", padding: "20px", borderRadius: "10px", boxShadow: "0 2px 4px rgba(0,0,0,0.05)" }}>
        <h3 style={{ marginTop: 0 }}>Latest Incoming Reports</h3>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #eee", color: "#7f8c8d" }}>
              <th style={{ padding: "10px" }}>ID</th>
              <th style={{ padding: "10px" }}>Title</th>
              <th style={{ padding: "10px" }}>Status</th>
              <th style={{ padding: "10px" }}>Priority</th>
              <th style={{ padding: "10px" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {recentIssues.map((issue) => (
              <tr key={issue.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "10px" }}>#{issue.id}</td>
                <td style={{ padding: "10px", fontWeight: "bold" }}>{issue.title}</td>
                <td style={{ padding: "10px" }}>
                  <span style={{ color: getStatusColor(issue.status) }}>{formatStatus(issue.status)}</span>
                </td>
                <td style={{ padding: "10px" }}>{formatPriorityLabel(issue.priority)}</td>
                <td style={{ padding: "10px" }}>
                  <button
                    onClick={() => navigate(`/admin/issue/${issue.id}`)}
                    style={{ padding: "5px 10px", cursor: "pointer", background: "#ecf0f1", border: "none", borderRadius: "3px" }}
                  >
                    Review
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, color }) => (
  <div
    style={{
      flex: 1,
      minWidth: "220px",
      backgroundColor: "white",
      padding: "20px",
      borderRadius: "10px",
      borderLeft: `5px solid ${color}`,
      boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
    }}
  >
    <h3 style={{ margin: 0, color: "#7f8c8d" }}>{title}</h3>
    <h1 style={{ margin: "10px 0 0 0", color, fontSize: "36px" }}>{value || 0}</h1>
  </div>
);

const formatStatus = (status) => {
  const labels = {
    OPEN: "Open",
    IN_PROGRESS: "In Progress",
    RESOLVED: "Resolved",
    REJECTED: "Rejected",
  };

  return labels[status] || status;
};

const getStatusColor = (status) => {
  const colors = {
    OPEN: "#ea580c",
    IN_PROGRESS: "#0284c7",
    RESOLVED: "#16a34a",
    REJECTED: "#b91c1c",
  };

  return colors[status] || "#64748b";
};

const formatPriorityLabel = (priority) => {
  const labels = {
    LOW: "Low",
    MEDIUM: "Medium",
    HIGH: "High",
    CRITICAL: "Critical",
  };

  return labels[priority] || priority;
};

export default AdminDashboard;
