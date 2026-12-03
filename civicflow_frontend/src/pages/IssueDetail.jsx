import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";

const defaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow, iconAnchor: [12, 41] });
L.Marker.prototype.options.icon = defaultIcon;

const statusConfig = {
  OPEN: { label: "Open", color: "text-amber-700", badge: "bg-amber-50 border-amber-200" },
  IN_PROGRESS: { label: "In Progress", color: "text-sky-700", badge: "bg-sky-50 border-sky-200" },
  RESOLVED: { label: "Resolved", color: "text-emerald-700", badge: "bg-emerald-50 border-emerald-200" },
  REJECTED: { label: "Rejected", color: "text-rose-700", badge: "bg-rose-50 border-rose-200" },
};

const priorityConfig = {
  LOW: { label: "Low", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  MEDIUM: { label: "Medium", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  HIGH: { label: "High", badge: "bg-orange-50 text-orange-700 border-orange-200" },
  CRITICAL: { label: "Critical", badge: "bg-rose-50 text-rose-700 border-rose-200" },
};

const formatDate = (value) => {
  if (!value) return "Unknown date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const normalizeIssue = (issue) => ({
  ...issue,
  assigned_to: issue?.assigned_to ? String(issue.assigned_to) : "",
  assigned_to_name: issue?.assigned_to_name || "",
  assigned_to_email: issue?.assigned_to_email || "",
  assigned_officer: issue?.assigned_officer ? String(issue.assigned_officer) : "",
  assigned_officer_name: issue?.assigned_officer_name || "",
  title: issue?.title || "Untitled issue",
  description: issue?.description || "No description provided.",
  status: issue?.status || "OPEN",
  priority: issue?.priority || "MEDIUM",
  reporter_name: issue?.reporter_name || "Unknown reporter",
  address: issue?.address || "Address not provided",
});

const normalizeWorkers = (payload) => {
  const list = Array.isArray(payload) ? payload : payload?.results || [];

  return list.map((worker) => ({
    ...worker,
    id: String(worker.id),
    name: worker.name || worker.email || "Unnamed worker",
  }));
};

const IssueDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const userRole = localStorage.getItem("userRole");
  const isAdmin = userRole === "ADMIN";
  const isAdminOrOfficer = isAdmin || userRole === "OFFICER";
  const dashboardPath = userRole === "CITIZEN" ? "/citizen/dashboard" : "/dashboard";
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [workers, setWorkers] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [assignedWorker, setAssignedWorker] = useState("");
  const [assignedOfficer, setAssignedOfficer] = useState("");
  const [updating, setUpdating] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");
  const [resolutionProof, setResolutionProof] = useState(null);
  const [resolutionProofError, setResolutionProofError] = useState("");

  const applyIssueState = (rawIssue) => {
    const normalized = normalizeIssue(rawIssue);
    setIssue(normalized);
    setStatus(normalized.status);
    setAssignedWorker(normalized.assigned_to || "");
    setAssignedOfficer(normalized.assigned_officer || "");
  };

  useEffect(() => {
    let timer;
    if (notice) timer = window.setTimeout(() => setNotice(""), 2500);
    return () => { if (timer) window.clearTimeout(timer); };
  }, [notice]);

  useEffect(() => {
    const fetchIssueDetail = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(`/issues/${id}/`);
        applyIssueState(response.data);
      } catch (fetchError) {
        console.error("Error loading issue:", fetchError);
        setError("We couldn't load this issue.");
      } finally {
        setLoading(false);
      }
    };
    fetchIssueDetail();
  }, [id]);

  useEffect(() => {
    if (!issue?.resolved_image) return undefined;

    let cancelled = false;
    let objectUrl;

    const fetchResolutionProof = async () => {
      try {
        const response = await api.get(issue.resolved_image, {
          responseType: "blob",
        });
        objectUrl = URL.createObjectURL(response.data);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setResolutionProof({ source: issue.resolved_image, url: objectUrl });
        setResolutionProofError("");
      } catch (fetchError) {
        console.error("Error loading resolution evidence:", fetchError);
        if (!cancelled) setResolutionProofError(issue.resolved_image);
      }
    };

    fetchResolutionProof();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [issue?.resolved_image]);

  useEffect(() => {
    if (!isAdminOrOfficer) {
      return;
    }

    const fetchAssignmentOptions = async () => {
      try {
        if (isAdmin) {
          const response = await api.get("/auth/officers/");
          setOfficers(normalizeWorkers(response.data));
        } else {
          const response = await api.get("/auth/workers/");
          setWorkers(normalizeWorkers(response.data).filter((worker) => worker.is_active));
        }
      } catch (fetchError) {
        console.error("Error loading assignment options:", fetchError);
      }
    };

    fetchAssignmentOptions();
  }, [isAdmin, isAdminOrOfficer]);

  const location = useMemo(() => {
    if (!issue) return null;
    const latitude = issue.latitude ? Number(issue.latitude) : null;
    const longitude = issue.longitude ? Number(issue.longitude) : null;
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;
    if (latitude === null || longitude === null) return null;
    return { latitude, longitude };
  }, [issue]);

  const handleStatusChange = async () => {
    setUpdating(true);
    try {
      const response = await api.patch(`/issues/${id}/`, { status });
      const normalized = normalizeIssue(response.data);
      applyIssueState(response.data);
      setNotice(`Issue moved to ${statusConfig[normalized.status]?.label || normalized.status}.`);
    } catch (updateError) {
      console.error("Update failed:", updateError);
      setNotice("Failed to update issue status.");
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignment = async () => {
    setAssigning(true);
    try {
      const response = await api.patch(`/issues/${id}/`, {
        ...(isAdmin
          ? { assigned_officer: assignedOfficer || null }
          : { assigned_to: assignedWorker || null }),
      });
      const normalized = normalizeIssue(response.data);
      applyIssueState(response.data);
      setNotice(
        isAdmin
          ? normalized.assigned_officer_name
            ? `Assigned to ${normalized.assigned_officer_name}.`
            : "Officer assignment cleared."
          : normalized.assigned_to_name
            ? `Assigned to ${normalized.assigned_to_name}.`
            : "Worker assignment cleared.",
      );
    } catch (assignError) {
      console.error("Assign failed:", assignError);
      setNotice("Failed to update assignment.");
    } finally {
      setAssigning(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm("Are you sure you want to delete this issue? This action cannot be undone.");
    if (!confirmed) return;
    setDeleting(true);
    try {
      await api.delete(`/issues/${id}/`);
      navigate(dashboardPath);
    } catch (deleteError) {
      console.error("Delete failed:", deleteError);
      setNotice("Failed to delete issue.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-5 h-14 w-14 animate-spin rounded-full border-4 border-slate-700 border-t-cyan-400" />
          <h1 className="text-2xl font-bold tracking-tight">Loading issue details</h1>
          <p className="mt-2 text-sm text-slate-400">Pulling the latest report data, evidence, and location details.</p>
        </div>
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4">
        <div className="max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-2xl">
          <h1 className="text-2xl font-bold tracking-tight">Issue unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">{error || "Issue not found."}</p>
          <button onClick={() => navigate(dashboardPath)} className="mt-6 inline-flex rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-200">Back to dashboard</button>
        </div>
      </div>
    );
  }

  const issueStatus = statusConfig[issue.status] || statusConfig.OPEN;
  const issuePriority = priorityConfig[issue.priority] || priorityConfig.MEDIUM;
  const selectedAssignee = isAdmin ? assignedOfficer : assignedWorker;
  const assignmentOptions = isAdmin ? officers : workers;
  const currentAssigneeId = isAdmin ? issue.assigned_officer : issue.assigned_to;
  const currentAssigneeName = isAdmin
    ? issue.assigned_officer_name
    : issue.assigned_to_name;
  const isAssignmentChanged = String(selectedAssignee) !== String(currentAssigneeId || "");

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6">
          <button onClick={() => navigate(dashboardPath)} className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"><span>&lt;-</span>Back to dashboard</button>
        </div>
        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.95fr]">
          <section className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-6 shadow-2xl shadow-slate-950/40">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Issue #{issue.id}</div>
                <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] text-white sm:text-5xl">{issue.title}</h1>
                <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-400 sm:text-base">{issue.description}</p>
              </div>
              <div className={`inline-flex items-center self-start rounded-full border px-4 py-2 text-sm font-semibold ${issueStatus.badge} ${issueStatus.color}`}>{issueStatus.label}</div>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Priority</div><div className={`mt-3 inline-flex rounded-full border px-3 py-1 text-sm font-semibold ${issuePriority.badge}`}>{issuePriority.label}</div></div>
              <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Reported by</div><div className="mt-3 text-base font-semibold text-white">{issue.reporter_name}</div></div>
              <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Created</div><div className="mt-3 text-base font-semibold text-white">{formatDate(issue.created_at)}</div></div>
              <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5"><div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Address</div><div className="mt-3 text-base font-semibold text-white">{issue.address}</div></div>
            </div>
            {isAdminOrOfficer && (
              <div className="mt-8 rounded-[2rem] border border-slate-800 bg-slate-950/70 p-5">
                <div className="flex flex-col gap-6">
                  <div>
                    <h2 className="text-xl font-bold tracking-[-0.03em] text-white">Manage issue</h2>
                    <p className="mt-1 text-sm text-slate-400">
                      {isAdmin
                        ? "Assign this issue to an Officer and update its workflow state."
                        : "Assign this issue to one of your linked Field Workers and update its workflow state."}
                    </p>
                  </div>

                  <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                        {isAdmin ? "Assigned Officer" : "Assigned Field Worker"}
                      </div>
                      <div className="mt-3 text-lg font-semibold text-white">
                        {currentAssigneeName || "Unassigned"}
                      </div>
                      <div className="mt-1 text-sm text-slate-400">
                        {isAdmin
                          ? "Responsible Officer"
                          : issue.assigned_to_email || "No linked Field Worker has been assigned yet."}
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row xl:flex-col">
                      <select
                        value={selectedAssignee}
                        onChange={(event) =>
                          isAdmin
                            ? setAssignedOfficer(event.target.value)
                            : setAssignedWorker(event.target.value)
                        }
                        className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                        disabled={assigning || (assignmentOptions.length === 0 && !currentAssigneeId)}
                      >
                        <option value="">Unassigned</option>
                        {currentAssigneeId &&
                          !assignmentOptions.some(
                            (assignee) => String(assignee.id) === String(currentAssigneeId),
                          ) && (
                            <option value={currentAssigneeId}>
                              {currentAssigneeName || "Unavailable assignee"}
                            </option>
                          )}
                        {assignmentOptions.map((assignee) => (
                          <option key={assignee.id} value={assignee.id}>
                            {assignee.name}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={handleAssignment}
                        disabled={
                          assigning ||
                          (assignmentOptions.length === 0 && !currentAssigneeId) ||
                          !isAssignmentChanged
                        }
                        className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {assigning
                          ? "Saving..."
                          : selectedAssignee
                            ? isAdmin ? "Assign Officer" : "Assign worker"
                            : "Clear assignment"}
                      </button>
                      <div className="max-w-sm rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-sm text-slate-300">
                        <span className="font-semibold text-white">
                          {isAdmin ? "Active Officers:" : "Your linked Field Workers:"}
                        </span>{" "}
                        {assignmentOptions.length > 0
                          ? assignmentOptions.map((assignee) => assignee.name).join(", ")
                          : isAdmin ? "No active Officers found" : "No linked Field Workers found"}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-white">Workflow status</h3>
                      <p className="mt-1 text-sm text-slate-400">
                        Change the issue state once review or field work progresses.
                      </p>
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20">
                        <option value="OPEN">Open</option><option value="IN_PROGRESS">In Progress</option><option value="RESOLVED">Resolved</option><option value="REJECTED">Rejected</option>
                      </select>
                      <button onClick={handleStatusChange} disabled={updating} className="rounded-2xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-wait disabled:opacity-70">{updating ? "Updating..." : "Update status"}</button>
                      {isAdmin && (
                        <button onClick={handleDelete} disabled={deleting} className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-5 py-3 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:cursor-wait disabled:opacity-70">{deleting ? "Deleting..." : "Delete issue"}</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          <div className="space-y-6">
            {issue.image && (
              <section className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-5 shadow-2xl shadow-slate-950/40">
                <h2 className="text-xl font-bold tracking-[-0.03em] text-white">Photo evidence</h2>
                <p className="mt-2 text-sm leading-6 text-slate-400">Evidence uploaded with the original issue report.</p>
                <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-slate-800 bg-slate-950/60"><img src={issue.image} alt="Issue evidence" className="h-full max-h-[26rem] w-full object-cover" /></div>
              </section>
            )}
            <section className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-5 shadow-2xl shadow-slate-950/40">
              <h2 className="text-xl font-bold tracking-[-0.03em] text-white">Resolution Evidence</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Status: <span className={`font-semibold ${issueStatus.color}`}>{issueStatus.label}</span>
              </p>
              {!issue.resolved_image ? (
                <p className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-400">
                  Resolution proof has not been uploaded yet.
                </p>
              ) : resolutionProof?.source === issue.resolved_image ? (
                <>
                  <div className="mt-5 overflow-hidden rounded-[1.5rem] border border-slate-800 bg-slate-950/60">
                    <img
                      src={resolutionProof.url}
                      alt="Field worker resolution proof"
                      className="max-h-[32rem] w-full object-contain"
                    />
                  </div>
                  <a
                    href={resolutionProof.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                  >
                    Open image full size
                  </a>
                </>
              ) : resolutionProofError === issue.resolved_image ? (
                <p className="mt-5 rounded-2xl border border-rose-900/60 bg-rose-950/30 p-4 text-sm text-rose-200">
                  Resolution evidence could not be loaded.
                </p>
              ) : (
                <p className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-400">
                  Loading resolution evidence...
                </p>
              )}
            </section>
            <section className="rounded-[2rem] border border-slate-800 bg-slate-900/80 p-5 shadow-2xl shadow-slate-950/40">
              <h2 className="text-xl font-bold tracking-[-0.03em] text-white">Location</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">Coordinates and map preview for the reported issue.</p>
              <div className="mt-5 rounded-[1.5rem] border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
                {location ? <div className="space-y-1"><div>Latitude: <span className="font-semibold text-white">{location.latitude.toFixed(6)}</span></div><div>Longitude: <span className="font-semibold text-white">{location.longitude.toFixed(6)}</span></div></div> : <div>No coordinate data is available for this report.</div>}
              </div>
              {location && (
                <div className="mt-5 h-[24rem] overflow-hidden rounded-[1.5rem] border border-slate-800">
                  <MapContainer center={[location.latitude, location.longitude]} zoom={15} style={{ height: "100%", width: "100%" }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
                    <Marker position={[location.latitude, location.longitude]}>
                      <Popup><div><strong>{issue.title}</strong><div>{issueStatus.label}</div></div></Popup>
                    </Marker>
                  </MapContainer>
                </div>
              )}
            </section>
          </div>
        </div>
        {notice ? <div className="fixed bottom-5 right-5 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 shadow-2xl">{notice}</div> : null}
      </div>
    </div>
  );
};

export default IssueDetail;
