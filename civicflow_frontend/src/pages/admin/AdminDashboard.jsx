import { useEffect, useMemo, useState } from "react";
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

const CHART_COLORS = ["#0ea5e9", "#f97316", "#ef4444", "#22c55e"];

const statusMap = {
  OPEN: { label: "Open", color: "#b45309", bg: "#fef3c7", border: "#fde68a", dot: "#f59e0b" },
  IN_PROGRESS: {
    label: "In Progress",
    color: "#0369a1",
    bg: "#e0f2fe",
    border: "#bae6fd",
    dot: "#0ea5e9",
  },
  RESOLVED: {
    label: "Resolved",
    color: "#047857",
    bg: "#d1fae5",
    border: "#a7f3d0",
    dot: "#10b981",
  },
  REJECTED: {
    label: "Rejected",
    color: "#b91c1c",
    bg: "#fee2e2",
    border: "#fecaca",
    dot: "#ef4444",
  },
};

const priorityMap = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

const styles = `
  .admin-dashboard-page {
    min-height: 100vh;
    background:
      radial-gradient(circle at top left, rgba(14, 165, 233, 0.16), transparent 28%),
      radial-gradient(circle at top right, rgba(249, 115, 22, 0.14), transparent 26%),
      linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%);
    color: #0f172a;
    padding: 28px 18px 48px;
  }
  .admin-dashboard-shell { max-width: 1380px; margin: 0 auto; }
  .admin-dashboard-header { display: flex; justify-content: space-between; gap: 18px; flex-wrap: wrap; margin-bottom: 24px; }
  .admin-dashboard-card { background: rgba(255, 255, 255, 0.88); border: 1px solid rgba(148, 163, 184, 0.2); border-radius: 28px; box-shadow: 0 24px 80px rgba(15, 23, 42, 0.08); backdrop-filter: blur(8px); }
  .hero-card { flex: 1 1 740px; padding: 28px; }
  .hero-kicker { display: inline-flex; padding: 8px 12px; border-radius: 999px; border: 1px solid #cbd5e1; color: #475569; background: #fff; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
  .hero-title { margin: 16px 0 8px; font-size: clamp(2.1rem, 4vw, 3.7rem); line-height: 0.96; letter-spacing: -0.05em; font-weight: 800; }
  .hero-text { margin: 0; max-width: 760px; color: #475569; font-size: 15px; line-height: 1.65; }
  .hero-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 22px; }
  .hero-button { border: none; border-radius: 16px; padding: 13px 18px; font-size: 14px; font-weight: 700; cursor: pointer; }
  .hero-button.primary { background: #0f172a; color: #fff; }
  .hero-button.secondary { background: #fff; color: #0f172a; border: 1px solid #cbd5e1; }
  .hero-side { width: min(100%, 320px); padding: 22px; display: grid; gap: 14px; }
  .side-label { font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; }
  .side-value { font-size: 38px; font-weight: 800; line-height: 1; letter-spacing: -0.04em; }
  .side-note { color: #475569; font-size: 13px; line-height: 1.5; }
  .stats-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 16px; margin-bottom: 24px; }
  .stat-card { padding: 22px; }
  .stat-label { margin-bottom: 10px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.08em; }
  .stat-value { font-size: 38px; line-height: 1; font-weight: 800; letter-spacing: -0.05em; margin-bottom: 8px; }
  .stat-note { color: #475569; font-size: 13px; }
  .chart-grid { display: grid; grid-template-columns: 1.4fr 1fr; gap: 18px; margin-bottom: 24px; }
  .panel-card { padding: 24px; }
  .panel-title { margin: 0 0 6px; font-size: 22px; font-weight: 800; }
  .panel-text { margin: 0 0 18px; color: #475569; font-size: 14px; line-height: 1.6; }
  .priority-legend { display: grid; gap: 10px; margin-top: 18px; }
  .priority-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; }
  .priority-name { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; color: #0f172a; }
  .priority-dot { width: 10px; height: 10px; border-radius: 999px; }
  .issues-card { padding: 24px; }
  .issues-header { display: flex; justify-content: space-between; gap: 14px; align-items: flex-start; flex-wrap: wrap; margin-bottom: 18px; }
  .issues-table-wrap { overflow-x: auto; }
  .issues-table { width: 100%; border-collapse: collapse; min-width: 920px; }
  .issues-table th { text-align: left; padding: 14px 16px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; border-bottom: 1px solid #e2e8f0; }
  .issues-table td { padding: 18px 16px; border-bottom: 1px solid #e2e8f0; vertical-align: top; font-size: 14px; }
  .issues-table tbody tr:hover { background: #f8fafc; }
  .issue-title { margin: 0 0 4px; font-size: 15px; font-weight: 800; }
  .issue-meta { font-size: 12px; color: #64748b; }
  .badge { display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
  .badge-dot { width: 8px; height: 8px; border-radius: 999px; flex-shrink: 0; }
  .review-button { border: none; border-radius: 14px; background: #0f172a; color: #fff; padding: 10px 14px; font-size: 13px; font-weight: 700; cursor: pointer; }
  .state-card { padding: 76px 24px; text-align: center; }
  .state-box { max-width: 520px; margin: 0 auto; padding: 28px; border-radius: 24px; background: rgba(255, 255, 255, 0.94); border: 1px solid rgba(148, 163, 184, 0.2); box-shadow: 0 24px 60px rgba(15, 23, 42, 0.08); }
  .state-title { margin: 0 0 10px; font-size: 24px; font-weight: 800; }
  .state-text { margin: 0; color: #475569; line-height: 1.6; font-size: 14px; }
  @media (max-width: 1150px) { .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .chart-grid { grid-template-columns: 1fr; } }
  @media (max-width: 700px) { .admin-dashboard-page { padding: 18px 12px 32px; } .stats-grid { grid-template-columns: 1fr; } .hero-card, .hero-side, .panel-card, .issues-card { padding: 20px; } .hero-actions { flex-direction: column; } .hero-button { width: 100%; } }
`;

const normalizeIssues = (payload) => {
  const list = Array.isArray(payload) ? payload : payload?.results || [];
  return list.map((issue) => ({
    ...issue,
    title: issue.title || "Untitled issue",
    status: issue.status || "OPEN",
    priority: issue.priority || "MEDIUM",
    reporter_name: issue.reporter_name || "Unknown reporter",
  }));
};

const formatDate = (value) => {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, resolved: 0, pending: 0, inProgress: 0, rejected: 0 });
  const [priorityData, setPriorityData] = useState([]);
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAdminData = async () => {
      setLoading(true);
      setError("");
      try {
        const [statsRes, issuesRes] = await Promise.all([api.get("/analytics/dashboard-stats/"), api.get("/issues/")]);
        const dashboardStats = statsRes.data || {};
        const normalizedIssues = normalizeIssues(issuesRes.data);
        setStats({
          total: dashboardStats.total_issues || normalizedIssues.length,
          resolved: dashboardStats.resolved_issues || 0,
          pending: dashboardStats.pending_issues || 0,
          inProgress: dashboardStats.in_progress_issues || 0,
          rejected: dashboardStats.rejected_issues || 0,
        });
        setPriorityData((dashboardStats.priority_counts || []).map((item) => ({ name: priorityMap[item.priority] || item.priority, value: item.count })));
        setRecentIssues(normalizedIssues.slice(0, 6));
      } catch (fetchError) {
        console.error("Error fetching admin data:", fetchError);
        setError("We couldn't load the admin dashboard right now.");
      } finally {
        setLoading(false);
      }
    };
    fetchAdminData();
  }, []);

  const barChartData = useMemo(() => [
    { name: "Open", count: stats.pending, fill: "#f59e0b" },
    { name: "In Progress", count: stats.inProgress, fill: "#0ea5e9" },
    { name: "Resolved", count: stats.resolved, fill: "#10b981" },
    { name: "Rejected", count: stats.rejected, fill: "#ef4444" },
  ], [stats]);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  if (loading) {
    return (
      <>
        <style>{styles}</style>
        <div className="admin-dashboard-page">
          <div className="admin-dashboard-shell state-card">
            <div className="state-box">
              <h1 className="state-title">Loading command center</h1>
              <p className="state-text">Pulling live issue counts, priority distribution, and the latest reports.</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <style>{styles}</style>
        <div className="admin-dashboard-page">
          <div className="admin-dashboard-shell state-card">
            <div className="state-box">
              <h1 className="state-title">Dashboard unavailable</h1>
              <p className="state-text">{error}</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{styles}</style>
      <div className="admin-dashboard-page">
        <div className="admin-dashboard-shell">
          <header className="admin-dashboard-header">
            <section className="admin-dashboard-card hero-card">
              <div className="hero-kicker">Super Admin overview</div>
              <h1 className="hero-title">Super Admin command center</h1>
              <p className="hero-text">Monitor live issue flow, watch resolution progress, and jump straight into review when the city queue needs intervention.</p>
              <div className="hero-actions">
                <button className="hero-button primary" onClick={() => navigate("/admin/AdminIssues")}>Open issue board</button>
                <button className="hero-button secondary" onClick={() => navigate("/admin/ai-validation")}>Open AI validation</button>
                <button className="hero-button secondary" onClick={() => navigate("/dashboard")}>Open operations dashboard</button>
                <button className="hero-button secondary" onClick={handleLogout}>Sign out</button>
              </div>
            </section>
            <aside className="admin-dashboard-card hero-side">
              <div className="side-label">Resolution rate</div>
              <div className="side-value">{stats.total ? Math.round((stats.resolved / stats.total) * 100) : 0}%</div>
              <div className="side-note">Based on current live issues returned by the dashboard statistics endpoint.</div>
            </aside>
          </header>

          <section className="stats-grid">
            <article className="admin-dashboard-card stat-card"><div className="stat-label">Total reports</div><div className="stat-value">{stats.total}</div><div className="stat-note">All submitted issues.</div></article>
            <article className="admin-dashboard-card stat-card"><div className="stat-label">Open</div><div className="stat-value" style={{ color: "#f59e0b" }}>{stats.pending}</div><div className="stat-note">Awaiting triage or assignment.</div></article>
            <article className="admin-dashboard-card stat-card"><div className="stat-label">In progress</div><div className="stat-value" style={{ color: "#0ea5e9" }}>{stats.inProgress}</div><div className="stat-note">Currently being worked on.</div></article>
            <article className="admin-dashboard-card stat-card"><div className="stat-label">Resolved</div><div className="stat-value" style={{ color: "#10b981" }}>{stats.resolved}</div><div className="stat-note">Closed successfully.</div></article>
            <article className="admin-dashboard-card stat-card"><div className="stat-label">Rejected</div><div className="stat-value" style={{ color: "#ef4444" }}>{stats.rejected}</div><div className="stat-note">Closed as invalid or not actionable.</div></article>
          </section>

          <section className="admin-dashboard-card panel-card" aria-labelledby="staff-management-title">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="staff-management-title" className="panel-title">Staff management</h2>
                <p className="panel-text mb-0">
                  Create Officer and Field Worker accounts, update reporting relationships, and manage account access.
                </p>
              </div>
              <button
                type="button"
                className="hero-button primary"
                onClick={() => navigate("/admin/staff")}
              >
                Manage staff
              </button>
            </div>
          </section>

          <section className="chart-grid">
            <article className="admin-dashboard-card panel-card">
              <h2 className="panel-title">Status flow</h2>
              <p className="panel-text">A quick read on how the current city issue queue is distributed across workflow states.</p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={barChartData}>
                  <XAxis dataKey="name" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: "rgba(148, 163, 184, 0.12)" }} />
                  <Bar dataKey="count" radius={[12, 12, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </article>
            <article className="admin-dashboard-card panel-card">
              <h2 className="panel-title">Priority mix</h2>
              <p className="panel-text">Priority totals come from the analytics endpoint and reflect real issue records.</p>
              {priorityData.length ? (
                <>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={priorityData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={4}>
                        {priorityData.map((entry, index) => <Cell key={`${entry.name}-${entry.value}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="priority-legend">
                    {priorityData.map((entry, index) => (
                      <div className="priority-row" key={`${entry.name}-legend`}>
                        <span className="priority-name"><span className="priority-dot" style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />{entry.name}</span>
                        <strong>{entry.value}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : <p className="panel-text">No priority data is available yet.</p>}
            </article>
          </section>

          <section className="admin-dashboard-card issues-card">
            <div className="issues-header">
              <div>
                <h2 className="panel-title">Latest incoming reports</h2>
                <p className="panel-text">The newest real issues from the API, ready for detailed review.</p>
              </div>
              <button className="hero-button secondary" onClick={() => navigate("/admin/AdminIssues")}>View all issues</button>
            </div>
            {recentIssues.length ? (
              <div className="issues-table-wrap">
                <table className="issues-table">
                  <thead><tr><th>ID</th><th>Issue</th><th>Status</th><th>Priority</th><th>Reported</th><th>Action</th></tr></thead>
                  <tbody>
                    {recentIssues.map((issue) => {
                      const status = statusMap[issue.status] || statusMap.OPEN;
                      return (
                        <tr key={issue.id}>
                          <td>#{issue.id}</td>
                          <td><p className="issue-title">{issue.title}</p><div className="issue-meta">{issue.reporter_name}</div></td>
                          <td><span className="badge" style={{ color: status.color, background: status.bg, border: `1px solid ${status.border}` }}><span className="badge-dot" style={{ background: status.dot }} />{status.label}</span></td>
                          <td>{priorityMap[issue.priority] || issue.priority}</td>
                          <td>{formatDate(issue.created_at)}</td>
                          <td><button className="review-button" onClick={() => navigate(`/admin/issue/${issue.id}`)}>Review</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p className="panel-text">No issues are available to review yet.</p>}
          </section>
        </div>
      </div>
    </>
  );
};

export default AdminDashboard;
