import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";

const STATUS_OPTIONS = ["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "REJECTED"];

const statusConfig = {
  OPEN: {
    label: "Open",
    color: "#b91c1c",
    bg: "#fee2e2",
    border: "#fecaca",
    accent: "#ef4444",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "#b45309",
    bg: "#fef3c7",
    border: "#fde68a",
    accent: "#f59e0b",
  },
  RESOLVED: {
    label: "Resolved",
    color: "#047857",
    bg: "#d1fae5",
    border: "#a7f3d0",
    accent: "#10b981",
  },
  REJECTED: {
    label: "Rejected",
    color: "#475569",
    bg: "#e2e8f0",
    border: "#cbd5e1",
    accent: "#64748b",
  },
};

const priorityConfig = {
  LOW: { label: "Low", color: "#166534", bg: "#dcfce7", dot: "#22c55e" },
  MEDIUM: { label: "Medium", color: "#a16207", bg: "#fef9c3", dot: "#eab308" },
  HIGH: { label: "High", color: "#b45309", bg: "#fed7aa", dot: "#f97316" },
  CRITICAL: { label: "Critical", color: "#7f1d1d", bg: "#fee2e2", dot: "#ef4444" },
};

const styles = `
  * { box-sizing: border-box; }

  .admin-issues-page {
    min-height: 100vh;
    background:
      radial-gradient(circle at top left, rgba(14, 165, 233, 0.16), transparent 30%),
      radial-gradient(circle at top right, rgba(249, 115, 22, 0.12), transparent 28%),
      linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%);
    color: #0f172a;
    padding: 32px 20px 48px;
  }

  .admin-issues-shell {
    max-width: 1360px;
    margin: 0 auto;
  }

  .admin-issues-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 20px;
    margin-bottom: 28px;
    flex-wrap: wrap;
  }

  .admin-issues-kicker {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.82);
    border: 1px solid rgba(148, 163, 184, 0.28);
    color: #475569;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .admin-issues-title {
    margin: 14px 0 8px;
    font-size: clamp(2rem, 3.8vw, 3.6rem);
    line-height: 0.96;
    font-weight: 800;
    letter-spacing: -0.04em;
  }

  .admin-issues-subtitle {
    max-width: 760px;
    margin: 0;
    color: #475569;
    font-size: 15px;
    line-height: 1.6;
  }

  .admin-back-btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    border: none;
    border-radius: 16px;
    background: #0f172a;
    color: #f8fafc;
    font-size: 14px;
    font-weight: 700;
    padding: 14px 18px;
    cursor: pointer;
    box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }

  .admin-back-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 16px 36px rgba(15, 23, 42, 0.2);
  }

  .admin-stats-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 24px;
  }

  .admin-stat-card {
    padding: 20px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.84);
    border: 1px solid rgba(148, 163, 184, 0.2);
    box-shadow: 0 18px 50px rgba(148, 163, 184, 0.12);
    backdrop-filter: blur(8px);
  }

  .admin-stat-label {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #64748b;
    margin-bottom: 12px;
  }

  .admin-stat-value {
    font-size: 38px;
    line-height: 1;
    font-weight: 800;
    letter-spacing: -0.05em;
    margin-bottom: 8px;
  }

  .admin-stat-note {
    color: #475569;
    font-size: 13px;
  }

  .admin-board {
    border-radius: 28px;
    background: rgba(255, 255, 255, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.2);
    box-shadow: 0 24px 80px rgba(30, 41, 59, 0.08);
    overflow: hidden;
  }

  .admin-toolbar {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 24px;
    border-bottom: 1px solid #e2e8f0;
    flex-wrap: wrap;
  }

  .admin-search {
    flex: 1 1 360px;
    min-width: 240px;
    position: relative;
  }

  .admin-search-input {
    width: 100%;
    padding: 14px 16px 14px 48px;
    border: 1px solid #cbd5e1;
    border-radius: 18px;
    background: #fff;
    font-size: 14px;
    color: #0f172a;
    outline: none;
    transition: border-color 0.18s ease, box-shadow 0.18s ease;
  }

  .admin-search-input:focus {
    border-color: #0ea5e9;
    box-shadow: 0 0 0 4px rgba(14, 165, 233, 0.12);
  }

  .admin-search-icon {
    position: absolute;
    left: 18px;
    top: 50%;
    transform: translateY(-50%);
    color: #64748b;
    font-size: 16px;
    font-weight: 700;
  }

  .admin-filter-group {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .admin-filter-btn {
    border: 1px solid #cbd5e1;
    background: #fff;
    color: #334155;
    border-radius: 999px;
    padding: 10px 14px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.18s ease;
  }

  .admin-filter-btn.active {
    color: #fff;
    border-color: #0f172a;
    background: #0f172a;
  }

  .admin-summary {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 24px;
    background: #f8fafc;
    border-bottom: 1px solid #e2e8f0;
    color: #475569;
    font-size: 13px;
    flex-wrap: wrap;
  }

  .admin-table-scroll {
    overflow-x: auto;
  }

  .admin-table {
    width: 100%;
    border-collapse: collapse;
    min-width: 1040px;
  }

  .admin-table thead {
    background: #fff;
  }

  .admin-table th {
    padding: 16px 24px;
    text-align: left;
    font-size: 12px;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    border-bottom: 1px solid #e2e8f0;
  }

  .admin-table td {
    padding: 18px 24px;
    border-bottom: 1px solid #e2e8f0;
    vertical-align: top;
  }

  .admin-table tbody tr:hover {
    background: #f8fafc;
  }

  .issue-id {
    font-size: 13px;
    font-weight: 800;
    color: #0ea5e9;
  }

  .issue-title {
    font-size: 15px;
    font-weight: 800;
    color: #0f172a;
    margin: 0 0 6px;
  }

  .issue-description {
    margin: 0;
    font-size: 13px;
    line-height: 1.55;
    color: #475569;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .issue-meta {
    display: grid;
    gap: 4px;
    font-size: 12px;
    color: #64748b;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
  }

  .badge-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    flex-shrink: 0;
  }

  .status-select {
    min-width: 160px;
    padding: 11px 14px;
    border-radius: 14px;
    border: 1px solid #cbd5e1;
    background: #fff;
    color: #0f172a;
    font-size: 13px;
    font-weight: 700;
    outline: none;
  }

  .status-select:disabled {
    opacity: 0.65;
    cursor: wait;
  }

  .action-link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 10px 14px;
    border-radius: 14px;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    color: #1d4ed8;
    text-decoration: none;
    font-size: 13px;
    font-weight: 800;
  }

  .action-link:hover {
    background: #dbeafe;
  }

  .admin-state {
    padding: 72px 24px;
    text-align: center;
  }

  .admin-state-card {
    max-width: 520px;
    margin: 0 auto;
    padding: 28px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.94);
    border: 1px solid rgba(148, 163, 184, 0.2);
    box-shadow: 0 24px 60px rgba(30, 41, 59, 0.08);
  }

  .admin-state-title {
    margin: 0 0 10px;
    font-size: 24px;
    font-weight: 800;
  }

  .admin-state-text {
    margin: 0;
    color: #475569;
    line-height: 1.6;
    font-size: 14px;
  }

  .admin-state-btn {
    margin-top: 18px;
    border: none;
    border-radius: 14px;
    padding: 12px 16px;
    background: #0f172a;
    color: #fff;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }

  .assignment-stack {
    display: grid;
    gap: 10px;
    min-width: 220px;
  }

  .assign-button {
    border: none;
    border-radius: 14px;
    background: #0f172a;
    color: #fff;
    padding: 11px 14px;
    font-size: 13px;
    font-weight: 800;
    cursor: pointer;
    transition: opacity 0.18s ease, transform 0.18s ease;
  }

  .assign-button:hover {
    transform: translateY(-1px);
  }

  .assign-button:disabled {
    opacity: 0.55;
    cursor: not-allowed;
    transform: none;
  }

  .admin-toast {
    position: fixed;
    right: 20px;
    bottom: 20px;
    padding: 14px 18px;
    border-radius: 16px;
    background: #0f172a;
    color: #fff;
    box-shadow: 0 18px 48px rgba(15, 23, 42, 0.24);
    font-size: 14px;
    font-weight: 700;
    z-index: 1000;
  }

  @media (max-width: 1100px) {
    .admin-stats-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 700px) {
    .admin-issues-page {
      padding: 20px 12px 36px;
    }

    .admin-stats-grid {
      grid-template-columns: 1fr;
    }

    .admin-toolbar,
    .admin-summary {
      padding: 18px;
    }

    .admin-table th,
    .admin-table td {
      padding: 16px 18px;
    }

    .admin-back-btn {
      width: 100%;
      justify-content: center;
    }
  }
`;

const normalizeIssues = (payload) => {
  const rawIssues = Array.isArray(payload) ? payload : payload?.results || [];

  return rawIssues.map((issue) => ({
    ...issue,
    assigned_to: issue.assigned_to ? String(issue.assigned_to) : "",
    assigned_to_name: issue.assigned_to_name || "",
    assigned_to_email: issue.assigned_to_email || "",
    assigned_officer: issue.assigned_officer ? String(issue.assigned_officer) : "",
    assigned_officer_name: issue.assigned_officer_name || "",
    status: issue.status || "OPEN",
    priority: issue.priority || "MEDIUM",
    reporter_name: issue.reporter_name || "Unknown Reporter",
    title: issue.title || "Untitled issue",
    description: issue.description || "No description provided.",
    address: issue.address || "Address not provided",
  }));
};

const normalizeOfficers = (payload) => {
  const rawOfficers = Array.isArray(payload) ? payload : payload?.results || [];

  return rawOfficers.map((officer) => ({
    ...officer,
    id: String(officer.id),
    name: officer.name || officer.email || "Unnamed officer",
  }));
};

const formatDate = (value) => {
  if (!value) return "Unknown date";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const AdminIssues = () => {
  const navigate = useNavigate();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [toast, setToast] = useState("");
  const [officers, setOfficers] = useState([]);
  const [selectedOfficers, setSelectedOfficers] = useState({});
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [assignmentUpdatingId, setAssignmentUpdatingId] = useState(null);

  useEffect(() => {
    let toastTimer;

    if (toast) {
      toastTimer = window.setTimeout(() => setToast(""), 2500);
    }

    return () => {
      if (toastTimer) {
        window.clearTimeout(toastTimer);
      }
    };
  }, [toast]);

  const syncSelectedOfficers = (issueList) => {
    setSelectedOfficers(
      Object.fromEntries(issueList.map((issue) => [issue.id, issue.assigned_officer || ""])),
    );
  };

  const fetchBoardData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [issuesResponse, officersResponse] = await Promise.all([
        api.get("/issues/"),
        api.get("/auth/officers/"),
      ]);
      const normalizedIssues = normalizeIssues(issuesResponse.data);
      setIssues(normalizedIssues);
      setOfficers(normalizeOfficers(officersResponse.data));
      syncSelectedOfficers(normalizedIssues);
    } catch (fetchError) {
      console.error("Error fetching issue board data:", fetchError);
      setError("We couldn't load live issues and officers right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBoardData();
  }, [fetchBoardData]);

  const counts = useMemo(
    () => ({
      total: issues.length,
      open: issues.filter((issue) => issue.status === "OPEN").length,
      inProgress: issues.filter((issue) => issue.status === "IN_PROGRESS").length,
      resolved: issues.filter((issue) => issue.status === "RESOLVED").length,
      rejected: issues.filter((issue) => issue.status === "REJECTED").length,
    }),
    [issues],
  );

  const filteredIssues = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return issues.filter((issue) => {
      const matchesStatus = filterStatus === "ALL" || issue.status === filterStatus;
      const matchesSearch =
        !query ||
        String(issue.id).includes(query) ||
        issue.title.toLowerCase().includes(query) ||
        issue.description.toLowerCase().includes(query) ||
        issue.address.toLowerCase().includes(query) ||
        issue.reporter_name.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [issues, searchTerm, filterStatus]);

  const handleStatusUpdate = async (issueId, nextStatus) => {
    setStatusUpdatingId(issueId);

    try {
      const response = await api.patch(`/issues/${issueId}/`, { status: nextStatus });
      const updatedIssue = normalizeIssues([response.data])[0];

      setIssues((currentIssues) =>
        currentIssues.map((issue) => (issue.id === issueId ? updatedIssue : issue)),
      );
      setToast(`Issue #${issueId} marked as ${statusConfig[nextStatus]?.label || nextStatus}.`);
    } catch (updateError) {
      console.error("Failed to update status:", updateError);
      setToast(`Couldn't update issue #${issueId}.`);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleOfficerSelectionChange = (issueId, officerId) => {
    setSelectedOfficers((currentSelections) => ({
      ...currentSelections,
      [issueId]: officerId,
    }));
  };

  const handleAssignOfficer = async (issueId) => {
    const selectedOfficerId = selectedOfficers[issueId] ?? "";
    setAssignmentUpdatingId(issueId);

    try {
      const response = await api.patch(`/issues/${issueId}/`, {
        assigned_officer: selectedOfficerId || null,
      });
      const updatedIssue = normalizeIssues([response.data])[0];

      setIssues((currentIssues) =>
        currentIssues.map((issue) => (issue.id === issueId ? updatedIssue : issue)),
      );
      setSelectedOfficers((currentSelections) => ({
        ...currentSelections,
        [issueId]: updatedIssue.assigned_officer || "",
      }));
      setToast(
        updatedIssue.assigned_officer_name
          ? `Issue #${issueId} assigned to ${updatedIssue.assigned_officer_name}.`
          : `Issue #${issueId} is now unassigned from an Officer.`,
      );
    } catch (assignError) {
      console.error("Failed to assign Officer:", assignError);
      setToast(`Couldn't update Officer assignment for issue #${issueId}.`);
    } finally {
      setAssignmentUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <>
        <style>{styles}</style>
        <div className="admin-issues-page">
          <div className="admin-issues-shell admin-state">
            <div className="admin-state-card">
              <h1 className="admin-state-title">Loading live issues</h1>
              <p className="admin-state-text">
                Pulling the latest reports, priorities, workflow states, and Officers from the backend.
              </p>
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
        <div className="admin-issues-page">
          <div className="admin-issues-shell admin-state">
            <div className="admin-state-card">
              <h1 className="admin-state-title">Issue board unavailable</h1>
              <p className="admin-state-text">{error}</p>
              <button className="admin-state-btn" onClick={fetchBoardData}>
                Retry
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{styles}</style>
      <div className="admin-issues-page">
        <div className="admin-issues-shell">
          <header className="admin-issues-header">
            <div>
              <div className="admin-issues-kicker">Live Super Admin operations</div>
              <h1 className="admin-issues-title">Issue command board</h1>
              <p className="admin-issues-subtitle">
                Review real citizen reports, triage by status, and push workflow updates directly
                to the API from one place.
              </p>
            </div>

            <button className="admin-back-btn" onClick={() => navigate("/admin/AdminDashboard")}>
              <span>&lt;-</span>
              Back to Super Admin Dashboard
            </button>
          </header>

          <section className="admin-stats-grid">
            <article className="admin-stat-card">
              <div className="admin-stat-label">Total Reports</div>
              <div className="admin-stat-value">{counts.total}</div>
              <div className="admin-stat-note">All issues currently returned by the API.</div>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-label">Open</div>
              <div className="admin-stat-value" style={{ color: statusConfig.OPEN.accent }}>
                {counts.open}
              </div>
              <div className="admin-stat-note">Reports waiting for assignment or action.</div>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-label">In Progress</div>
              <div
                className="admin-stat-value"
                style={{ color: statusConfig.IN_PROGRESS.accent }}
              >
                {counts.inProgress}
              </div>
              <div className="admin-stat-note">Issues actively being worked on.</div>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-label">Resolved</div>
              <div className="admin-stat-value" style={{ color: statusConfig.RESOLVED.accent }}>
                {counts.resolved}
              </div>
              <div className="admin-stat-note">
                {counts.total ? Math.round((counts.resolved / counts.total) * 100) : 0}% resolved
                {" "}so far.
              </div>
            </article>
            <article className="admin-stat-card">
              <div className="admin-stat-label">Rejected</div>
              <div className="admin-stat-value" style={{ color: statusConfig.REJECTED.accent }}>
                {counts.rejected}
              </div>
              <div className="admin-stat-note">Closed out as invalid or not actionable.</div>
            </article>
          </section>

          <section className="admin-board">
            <div className="admin-toolbar">
              <div className="admin-search">
                <span className="admin-search-icon">#</span>
                <input
                  className="admin-search-input"
                  type="text"
                  placeholder="Search by ID, title, description, address, or reporter"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                />
              </div>

              <div className="admin-filter-group">
                {STATUS_OPTIONS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`admin-filter-btn${filterStatus === status ? " active" : ""}`}
                    onClick={() => setFilterStatus(status)}
                  >
                    {status === "ALL" ? "All" : statusConfig[status].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-summary">
              <span>
                Showing <strong>{filteredIssues.length}</strong> of <strong>{issues.length}</strong>{" "}
                live issues
              </span>
              <span>
                Filter:{" "}
                <strong>
                  {filterStatus === "ALL" ? "All statuses" : statusConfig[filterStatus].label}
                </strong>
              </span>
            </div>

            {filteredIssues.length === 0 ? (
              <div className="admin-state">
                <div className="admin-state-card">
                  <h2 className="admin-state-title">No matching issues</h2>
                  <p className="admin-state-text">
                    There are no live reports that match your current search and status filter.
                  </p>
                </div>
              </div>
            ) : (
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Issue</th>
                      <th>Reporter</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Assigned Officer</th>
                      <th>Assign Officer</th>
                      <th>Update Status</th>
                      <th>Reported</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredIssues.map((issue) => {
                      const priority = priorityConfig[issue.priority] || priorityConfig.MEDIUM;
                      const status = statusConfig[issue.status] || statusConfig.OPEN;
                      const selectedOfficerId = selectedOfficers[issue.id] ?? issue.assigned_officer ?? "";
                      const isAssignmentChanged =
                        String(selectedOfficerId) !== String(issue.assigned_officer || "");

                      return (
                        <tr key={issue.id}>
                          <td>
                            <div className="issue-id">#{issue.id}</div>
                          </td>
                          <td>
                            <h3 className="issue-title">{issue.title}</h3>
                            <p className="issue-description">{issue.description}</p>
                          </td>
                          <td>
                            <div className="issue-meta">
                              <span>{issue.reporter_name}</span>
                              <span>{issue.address}</span>
                            </div>
                          </td>
                          <td>
                            <span
                              className="badge"
                              style={{ color: priority.color, background: priority.bg }}
                            >
                              <span className="badge-dot" style={{ background: priority.dot }} />
                              {priority.label}
                            </span>
                          </td>
                          <td>
                            <span
                              className="badge"
                              style={{
                                color: status.color,
                                background: status.bg,
                                border: `1px solid ${status.border}`,
                              }}
                            >
                              <span className="badge-dot" style={{ background: status.accent }} />
                              {status.label}
                            </span>
                          </td>
                          <td>
                            <div className="issue-meta">
                              <span>{issue.assigned_officer_name || "Unassigned"}</span>
                              <span>
                                {issue.assigned_officer_name
                                  ? "Responsible Officer"
                                  : "Select an Officer below to assign this issue"}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className="assignment-stack">
                              <select
                                className="status-select"
                                value={selectedOfficerId}
                                disabled={
                                  assignmentUpdatingId === issue.id ||
                                  (officers.length === 0 && !issue.assigned_officer)
                                }
                                onChange={(event) =>
                                  handleOfficerSelectionChange(issue.id, event.target.value)
                                }
                              >
                                <option value="">Unassigned</option>
                                {issue.assigned_officer &&
                                  !officers.some(
                                    (officer) =>
                                      String(officer.id) === String(issue.assigned_officer),
                                  ) && (
                                    <option value={issue.assigned_officer}>
                                      {issue.assigned_officer_name || "Inactive Officer"}
                                    </option>
                                  )}
                                {officers.map((officer) => (
                                  <option key={officer.id} value={officer.id}>
                                    {officer.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                className="assign-button"
                                disabled={
                                  assignmentUpdatingId === issue.id ||
                                  (officers.length === 0 && !issue.assigned_officer) ||
                                  !isAssignmentChanged
                                }
                                onClick={() => handleAssignOfficer(issue.id)}
                              >
                                {assignmentUpdatingId === issue.id
                                  ? "Saving..."
                                  : selectedOfficerId
                                    ? "Assign"
                                    : "Clear"}
                              </button>
                            </div>
                          </td>
                          <td>
                            <select
                              className="status-select"
                              value={issue.status}
                              disabled={statusUpdatingId === issue.id}
                              onChange={(event) => handleStatusUpdate(issue.id, event.target.value)}
                            >
                              <option value="OPEN">Open</option>
                              <option value="IN_PROGRESS">In Progress</option>
                              <option value="RESOLVED">Resolved</option>
                              <option value="REJECTED">Rejected</option>
                            </select>
                          </td>
                          <td>
                            <div className="issue-meta">
                              <span>{formatDate(issue.created_at)}</span>
                              <span>
                                {issue.latitude && issue.longitude
                                  ? `${issue.latitude}, ${issue.longitude}`
                                  : "No coordinates"}
                              </span>
                            </div>
                          </td>
                          <td>
                            <Link to={`/admin/issue/${issue.id}`} className="action-link">
                              Open issue
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {toast ? <div className="admin-toast">{toast}</div> : null}
      </div>
    </>
  );
};

export default AdminIssues;
