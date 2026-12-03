import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";

const statusStyles = {
  OPEN: {
    label: "Open",
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    accent: "bg-amber-500",
  },
  PENDING: {
    label: "Pending",
    badge: "border-orange-200 bg-orange-50 text-orange-700",
    accent: "bg-orange-500",
  },
  IN_PROGRESS: {
    label: "In Progress",
    badge: "border-sky-200 bg-sky-50 text-sky-700",
    accent: "bg-sky-500",
  },
  RESOLVED: {
    label: "Resolved",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    accent: "bg-emerald-500",
  },
  REJECTED: {
    label: "Rejected",
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    accent: "bg-rose-500",
  },
};

const taskOrder = {
  IN_PROGRESS: 0,
  OPEN: 1,
  PENDING: 2,
  RESOLVED: 3,
  REJECTED: 4,
};

const normalizeStatus = (value) => {
  if (!value) return "OPEN";
  return String(value).trim().replace(/\s+/g, "_").toUpperCase();
};

const formatCoordinate = (value) => {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue.toFixed(5) : null;
};

const normalizeTasks = (payload) => {
  const taskList = Array.isArray(payload) ? payload : payload?.results || [];

  return taskList.map((task) => {
    const normalizedStatus = normalizeStatus(task.status);

    return {
      ...task,
      title: task.title || "Untitled task",
      description: task.description || "No task details were provided yet.",
      status: normalizedStatus,
      latitude: task.latitude,
      longitude: task.longitude,
    };
  });
};

const WorkerDashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMyTasks = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/issues/");
        setTasks(normalizeTasks(response.data));
      } catch (err) {
        console.error("Error fetching tasks:", err);
        setError("We couldn't load your assigned tasks. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchMyTasks();
  }, []);

  const stats = {
    total: tasks.length,
    active: tasks.filter((task) => task.status !== "RESOLVED" && task.status !== "REJECTED").length,
    inProgress: tasks.filter((task) => task.status === "IN_PROGRESS").length,
    resolved: tasks.filter((task) => task.status === "RESOLVED").length,
  };

  const orderedTasks = [...tasks].sort((firstTask, secondTask) => {
    const firstRank = taskOrder[firstTask.status] ?? 99;
    const secondRank = taskOrder[secondTask.status] ?? 99;

    if (firstRank !== secondRank) {
      return firstRank - secondRank;
    }

    const firstId = Number(firstTask.id);
    const secondId = Number(secondTask.id);

    if (Number.isFinite(firstId) && Number.isFinite(secondId)) {
      return firstId - secondId;
    }

    return String(firstTask.id).localeCompare(String(secondTask.id));
  });

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 px-4 py-12">
        <div className="mx-auto flex max-w-xl flex-col items-center rounded-[2rem] border border-slate-200 bg-white px-8 py-16 text-center shadow-xl shadow-slate-200/70">
          <div className="mb-6 h-14 w-14 animate-spin rounded-full border-4 border-slate-200 border-t-slate-900" />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Loading your task board</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Pulling assigned issues, progress status, and the next actions you can take.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-100 px-4 py-12">
        <div className="mx-auto max-w-xl rounded-[2rem] border border-rose-200 bg-white p-8 text-center shadow-lg shadow-slate-200/70">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50">
            <div className="h-3 w-3 rounded-full bg-rose-500" />
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">Task board unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Refresh page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-100 text-slate-900">
      <div className="absolute inset-x-0 top-0 -z-10 h-[26rem] bg-[radial-gradient(circle_at_top_left,_rgba(15,118,110,0.18),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(59,130,246,0.18),_transparent_28%)]" />

      <header className="border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
                Worker workspace
              </div>
              <h1 className="mt-4 text-4xl font-black tracking-[-0.04em] text-slate-950 sm:text-5xl">
                Assigned task dashboard
              </h1> 
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                Review field tasks, spot what needs attention first, and update completed work with proof images.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/"
                className="inline-flex items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
              >
                Home
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/50">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Total tasks</div>
            <div className="mt-3 text-4xl font-black tracking-[-0.05em] text-slate-950">{stats.total}</div>
            <p className="mt-2 text-sm text-slate-500">Every issue currently assigned to your account.</p>
          </article>

          <article className="rounded-[1.75rem] border border-amber-200 bg-amber-50/80 p-6 shadow-lg shadow-amber-100/50">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700">Action needed</div>
            <div className="mt-3 text-4xl font-black tracking-[-0.05em] text-amber-950">{stats.active}</div>
            <p className="mt-2 text-sm text-amber-800/80">Tasks still waiting for progress or final proof.</p>
          </article>

          <article className="rounded-[1.75rem] border border-sky-200 bg-sky-50/80 p-6 shadow-lg shadow-sky-100/50">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">In progress</div>
            <div className="mt-3 text-4xl font-black tracking-[-0.05em] text-sky-950">{stats.inProgress}</div>
            <p className="mt-2 text-sm text-sky-800/80">Work that is actively underway in the field.</p>
          </article>

          <article className="rounded-[1.75rem] border border-emerald-200 bg-emerald-50/80 p-6 shadow-lg shadow-emerald-100/50">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Resolved</div>
            <div className="mt-3 text-4xl font-black tracking-[-0.05em] text-emerald-950">{stats.resolved}</div>
            <p className="mt-2 text-sm text-emerald-800/80">Tasks already completed and submitted successfully.</p>
          </article>
        </section>

        <section className="mt-8 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-950">My tasks</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Open each card to upload proof, confirm completion, or review task details before going on site.
              </p>
            </div>
            {tasks.length > 0 ? (
              <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-700">
                {tasks.length} {tasks.length === 1 ? "task" : "tasks"} assigned
              </div>
            ) : null}
          </div>

          {tasks.length > 0 ? (
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              {orderedTasks.map((task) => {
                const status = statusStyles[task.status] || statusStyles.OPEN;
                const latitude = formatCoordinate(task.latitude);
                const longitude = formatCoordinate(task.longitude);
                const canUpdate = task.status !== "RESOLVED" && task.status !== "REJECTED";

                return (
                  <article
                    key={task.id}
                    className="group rounded-[1.75rem] border border-slate-200 bg-slate-50/80 p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-lg"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-500">Task #{task.id}</div>
                        <h3 className="mt-2 text-xl font-bold tracking-tight text-slate-950">{task.title}</h3>
                      </div>
                      <span className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold ${status.badge}`}>
                        <span className={`mr-2 h-2 w-2 rounded-full ${status.accent}`} />
                        {status.label}
                      </span>
                    </div>

                    <p className="mt-4 text-sm leading-6 text-slate-600">{task.description}</p>

                    <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Location</div>
                      <p className="mt-2 text-sm text-slate-700">
                        {latitude && longitude
                          ? `Latitude ${latitude}, Longitude ${longitude}`
                          : "No coordinates have been attached to this task."}
                      </p>
                    </div>

                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                      {canUpdate ? (
                        <Link
                          to={`/worker/update/${task.id}`}
                          className="inline-flex flex-1 items-center justify-center rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                        >
                          Update task
                        </Link>
                      ) : (
                        <div className="inline-flex flex-1 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700">
                          Task already closed
                        </div>
                      )}

                      <div className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-600">
                        Status: {status.label}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="py-16 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-slate-100">
                <div className="h-10 w-10 rounded-2xl border-2 border-dashed border-slate-300" />
              </div>
              <h3 className="mt-6 text-2xl font-bold tracking-tight text-slate-950">No tasks assigned right now</h3>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">
                When new field work is assigned to you, it will appear here with status details and the next action to take.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default WorkerDashboard;
