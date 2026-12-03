import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";

const STATUS_FILTERS = ["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED"];

const statusConfig = {
  OPEN: { label: "Open", color: "#b45309", bg: "#fef3c7", border: "#fde68a" },
  IN_PROGRESS: { label: "In Progress", color: "#0369a1", bg: "#e0f2fe", border: "#bae6fd" },
  RESOLVED: { label: "Resolved", color: "#047857", bg: "#d1fae5", border: "#a7f3d0" },
  REJECTED: { label: "Rejected", color: "#b91c1c", bg: "#fee2e2", border: "#fecaca" },
};

const priorityConfig = {
  LOW: { label: "Low", color: "#166534" },
  MEDIUM: { label: "Medium", color: "#a16207" },
  HIGH: { label: "High", color: "#c2410c" },
  CRITICAL: { label: "Critical", color: "#b91c1c" },
};

const normalizeIssues = (payload) => {
  const list = Array.isArray(payload) ? payload : payload?.results || [];
  return list.map((issue) => ({
    ...issue,
    title: issue.title || "Untitled issue",
    description: issue.description || "No description provided.",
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

const Dashboard = () => {
  const navigate = useNavigate();
  const userRole = localStorage.getItem("userRole");
  const roleLabels = {
    ADMIN: "Super Admin",
    OFFICER: "Officer",
    FIELD_WORKER: "Field Worker",
    CITIZEN: "Citizen",
  };
  const roleLabel = roleLabels[userRole] || "CivicFlow";
  const [issues, setIssues] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [stats, setStats] = useState({ total: 0, resolved: 0, pending: 0, inProgress: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");
      try {
        const [issuesRes, statsRes, workersRes] = await Promise.all([
          api.get("/issues/"),
          api.get("/analytics/dashboard-stats/"),
          userRole === "OFFICER" ? api.get("/auth/workers/") : Promise.resolve({ data: [] }),
        ]);
        const normalizedIssues = normalizeIssues(issuesRes.data);
        const backendData = statsRes.data || {};
        const statusArray = backendData.status_breakdown || [];
        const getCount = (statusKey) => statusArray.find((item) => item.status === statusKey)?.count || 0;
        setIssues(normalizedIssues);
        const workerList = Array.isArray(workersRes.data)
          ? workersRes.data
          : workersRes.data?.results || [];
        setWorkers(workerList);
        setStats({
          total: backendData.total_issues || normalizedIssues.length,
          resolved: getCount("RESOLVED"),
          pending: getCount("OPEN"),
          inProgress: getCount("IN_PROGRESS"),
          rejected: getCount("REJECTED"),
        });
      } catch (fetchError) {
        console.error("Error loading dashboard:", fetchError);
        setError("We couldn't load the operations dashboard.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userRole]);

  const filteredIssues = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return issues.filter((issue) => {
      const matchesStatus = statusFilter === "ALL" || issue.status === statusFilter;
      const matchesSearch =
        !query ||
        String(issue.id).includes(query) ||
        issue.title.toLowerCase().includes(query) ||
        issue.description.toLowerCase().includes(query) ||
        issue.reporter_name.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [issues, searchTerm, statusFilter]);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-5 h-14 w-14 animate-spin rounded-full border-4 border-slate-700 border-t-cyan-400" />
          <h1 className="text-2xl font-bold tracking-tight">Loading operations dashboard</h1>
          <p className="mt-2 text-sm text-slate-400">Pulling live issue volume, status totals, and the active queue.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
        <div className="max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-2xl">
          <h1 className="text-2xl font-bold tracking-tight">Dashboard unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="absolute inset-x-0 top-0 -z-10 h-[32rem] bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.22),_transparent_32%),radial-gradient(circle_at_top_right,_rgba(249,115,22,0.18),_transparent_26%)]" />
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{roleLabel} dashboard</div>
              <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] text-white sm:text-5xl">{roleLabel} issue control room</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400 sm:text-base">Track real issue flow, filter the active queue, and jump into any report that needs review or escalation.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              {userRole === "ADMIN" && <Link to="/admin/AdminDashboard" className="inline-flex items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10 px-5 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20">Open analytics</Link>}
              <button onClick={handleLogout} className="inline-flex items-center justify-center rounded-2xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:border-slate-600 hover:bg-slate-800">Sign out</button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {userRole === "OFFICER" && (
          <section className="mb-8 rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6">
            <h2 className="text-xl font-bold text-white">My Field Workers</h2>
            <p className="mt-1 text-sm text-slate-400">
              Workers linked to your Officer account are shown; inactive workers cannot receive tasks.
            </p>
            {workers.length ? (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {workers.map((worker) => (
                  <li key={worker.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <div className="font-semibold text-white">{worker.name}</div>
                    <div className="mt-1 text-sm text-slate-400">{worker.email}</div>
                    <div className={`mt-2 text-xs font-semibold ${worker.is_active ? "text-emerald-300" : "text-rose-300"}`}>
                      {worker.is_active ? "Active" : "Inactive"}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-400">No active Field Workers are linked to your account.</p>
            )}
          </section>
        )}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <article className="rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Total</div><div className="mt-3 text-4xl font-black tracking-[-0.05em] text-white">{stats.total}</div><p className="mt-2 text-sm text-slate-400">All issues currently in the system.</p></article>
          <article className="rounded-3xl border border-amber-500/20 bg-amber-500/10 p-6 shadow-2xl shadow-slate-950/40"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-200">Open</div><div className="mt-3 text-4xl font-black tracking-[-0.05em] text-amber-100">{stats.pending}</div><p className="mt-2 text-sm text-amber-100/80">Waiting for assignment or action.</p></article>
          <article className="rounded-3xl border border-sky-500/20 bg-sky-500/10 p-6 shadow-2xl shadow-slate-950/40"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-200">In progress</div><div className="mt-3 text-4xl font-black tracking-[-0.05em] text-sky-100">{stats.inProgress}</div><p className="mt-2 text-sm text-sky-100/80">Active work currently underway.</p></article>
          <article className="rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-6 shadow-2xl shadow-slate-950/40"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">Resolved</div><div className="mt-3 text-4xl font-black tracking-[-0.05em] text-emerald-100">{stats.resolved}</div><p className="mt-2 text-sm text-emerald-100/80">Successfully completed issues.</p></article>
          <article className="rounded-3xl border border-rose-500/20 bg-rose-500/10 p-6 shadow-2xl shadow-slate-950/40"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-200">Rejected</div><div className="mt-3 text-4xl font-black tracking-[-0.05em] text-rose-100">{stats.rejected}</div><p className="mt-2 text-sm text-rose-100/80">Closed as invalid or not actionable.</p></article>
        </section>

        <section className="mt-8 rounded-[2rem] border border-slate-800 bg-slate-900/80 p-5 shadow-2xl shadow-slate-950/40 sm:p-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by issue ID, title, description, or reporter"
                className="w-full rounded-2xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setStatusFilter(filter)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${statusFilter === filter ? "border-cyan-400 bg-cyan-400 text-slate-950" : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600"}`}
                >
                  {filter === "ALL" ? "All" : statusConfig[filter].label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-800 pt-4 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>Showing <span className="font-semibold text-white">{filteredIssues.length}</span> of <span className="font-semibold text-white">{issues.length}</span> issues</p>
            {(searchTerm || statusFilter !== "ALL") && <button onClick={() => { setSearchTerm(""); setStatusFilter("ALL"); }} className="text-left font-semibold text-cyan-300 transition hover:text-cyan-200 sm:text-right">Clear search and filters</button>}
          </div>
        </section>

        <section className="mt-8 space-y-4">
          {filteredIssues.length ? filteredIssues.map((issue) => {
            const status = statusConfig[issue.status] || statusConfig.OPEN;
            const priority = priorityConfig[issue.priority] || priorityConfig.MEDIUM;
            return (
              <article key={issue.id} className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-5 shadow-2xl shadow-slate-950/40 transition hover:border-slate-700 hover:bg-slate-900">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-sm font-semibold text-cyan-300">#{issue.id}</span>
                      <span className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold" style={{ color: status.color, backgroundColor: status.bg, borderColor: status.border }}>{status.label}</span>
                    </div>
                    <h2 className="mt-3 text-2xl font-bold tracking-[-0.03em] text-white">{issue.title}</h2>
                    <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">{issue.description}</p>
                    <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-400">
                      <span>Reporter: <span className="font-semibold text-slate-200">{issue.reporter_name}</span></span>
                      <span>Priority: <span style={{ color: priority.color }}>{priority.label}</span></span>
                      <span>Created: {formatDate(issue.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                    <Link to={`/admin/issue/${issue.id}`} className="inline-flex items-center justify-center rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200">Review issue</Link>
                  </div>
                </div>
              </article>
            );
          }) : (
            <div className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-12 text-center shadow-2xl shadow-slate-950/40">
              <h2 className="text-2xl font-bold tracking-[-0.03em] text-white">No matching issues</h2>
              <p className="mt-3 text-sm leading-6 text-slate-400">Try a broader search or switch the status filter to view the full queue again.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Dashboard;