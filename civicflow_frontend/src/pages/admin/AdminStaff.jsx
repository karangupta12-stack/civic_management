import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";

const staffName = (staff) =>
  `${staff.first_name || ""} ${staff.last_name || ""}`.trim() ||
  staff.username ||
  staff.email;

const listFromResponse = (payload) =>
  Array.isArray(payload) ? payload : payload?.results || [];

const AdminStaff = () => {
  const navigate = useNavigate();
  const [staff, setStaff] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    role: "OFFICER",
    username: "",
    email: "",
    password: "",
    first_name: "",
    last_name: "",
    officer: "",
  });

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [staffResponse, officersResponse] = await Promise.all([
        api.get("/auth/staff/"),
        api.get("/auth/officers/"),
      ]);
      setStaff(listFromResponse(staffResponse.data));
      setOfficers(listFromResponse(officersResponse.data));
    } catch (fetchError) {
      console.error("Could not load staff:", fetchError);
      setError("Staff accounts could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const updateStaff = async (id, changes, successMessage) => {
    setSavingId(id);
    setNotice("");
    try {
      const response = await api.patch(`/auth/staff/${id}/`, changes);
      setStaff((current) =>
        current.map((member) => (member.id === id ? response.data : member)),
      );
      if (response.data.role === "OFFICER" && "is_active" in changes) {
        setOfficers((current) => {
          const officer = {
            id: response.data.id,
            name: staffName(response.data),
            email: response.data.email,
          };
          return response.data.is_active
            ? [...current.filter((item) => item.id !== officer.id), officer]
            : current.filter((item) => item.id !== officer.id);
        });
      }
      setNotice(successMessage);
    } catch (updateError) {
      console.error("Could not update staff account:", updateError);
      setNotice("The staff account could not be updated.");
    } finally {
      setSavingId(null);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreating(true);
    setNotice("");
    try {
      const payload = {
        ...form,
        officer: form.role === "FIELD_WORKER" && form.officer ? form.officer : null,
      };
      const response = await api.post("/auth/staff/", payload);
      setStaff((current) => [...current, response.data]);
      if (response.data.role === "OFFICER") {
        setOfficers((current) => [
          ...current,
          {
            id: response.data.id,
            name: staffName(response.data),
            email: response.data.email,
          },
        ]);
      }
      setForm({
        role: "OFFICER",
        username: "",
        email: "",
        password: "",
        first_name: "",
        last_name: "",
        officer: "",
      });
      setNotice(`${response.data.role === "OFFICER" ? "Officer" : "Field Worker"} account created.`);
    } catch (createError) {
      console.error("Could not create staff account:", createError);
      const details = createError.response?.data;
      setNotice(
        typeof details === "object"
          ? Object.values(details).flat().join(" ")
          : "The staff account could not be created.",
      );
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">
              Super Admin
            </p>
            <h1 className="mt-2 text-4xl font-black tracking-tight">Staff management</h1>
            <p className="mt-2 text-slate-400">
              Manage Officer and Field Worker accounts and reporting relationships.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin/AdminDashboard")}
              className="rounded-xl border border-slate-700 px-4 py-2 font-semibold hover:bg-slate-800"
            >
              Back to dashboard
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl bg-white px-4 py-2 font-semibold text-slate-950 hover:bg-slate-200"
            >
              Sign out
            </button>
          </div>
        </header>

        {notice && (
          <div role="status" className="mb-5 rounded-xl border border-cyan-900 bg-cyan-950/60 p-4 text-cyan-100">
            {notice}
          </div>
        )}

        <section className="mb-8 rounded-3xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-bold">Create staff account</h2>
          <form onSubmit={handleCreate} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm text-slate-300">
              Account type
              <select
                value={form.role}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    role: event.target.value,
                    officer: "",
                  }))
                }
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white"
              >
                <option value="OFFICER">Officer</option>
                <option value="FIELD_WORKER">Field Worker</option>
              </select>
            </label>
            <label className="text-sm text-slate-300">
              Username
              <input required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white" />
            </label>
            <label className="text-sm text-slate-300">
              Email
              <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white" />
            </label>
            <label className="text-sm text-slate-300">
              Temporary password
              <input required type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white" />
            </label>
            <label className="text-sm text-slate-300">
              First name
              <input value={form.first_name} onChange={(event) => setForm({ ...form, first_name: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white" />
            </label>
            <label className="text-sm text-slate-300">
              Last name
              <input value={form.last_name} onChange={(event) => setForm({ ...form, last_name: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white" />
            </label>
            {form.role === "FIELD_WORKER" && (
              <label className="text-sm text-slate-300">
                Reporting Officer
                <select
                  value={form.officer}
                  onChange={(event) => setForm({ ...form, officer: event.target.value })}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white"
                >
                  <option value="">Not assigned</option>
                  {officers.map((officer) => (
                    <option key={officer.id} value={officer.id}>
                      {officer.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex items-end">
              <button
                type="submit"
                disabled={creating}
                className="w-full rounded-xl bg-cyan-400 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-300 disabled:opacity-60"
              >
                {creating ? "Creating..." : "Create account"}
              </button>
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-6 py-5">
            <h2 className="text-xl font-bold">Staff and reporting relationships</h2>
            <p className="mt-1 text-sm text-slate-400">
              Activate or deactivate staff, or link Field Workers to an Officer.
            </p>
          </div>
          {loading ? (
            <p className="p-8 text-slate-400">Loading staff accounts...</p>
          ) : error ? (
            <div className="p-8">
              <p className="text-rose-300">{error}</p>
              <button type="button" onClick={fetchStaff} className="mt-4 rounded-lg bg-white px-4 py-2 font-semibold text-slate-950">
                Retry
              </button>
            </div>
          ) : staff.length === 0 ? (
            <p className="p-8 text-slate-400">No staff accounts have been created.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-6 py-4">Staff member</th>
                    <th className="px-6 py-4">Role</th>
                    <th className="px-6 py-4">Reports to</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Account action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {staff.map((member) => (
                    <tr key={member.id}>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-white">{staffName(member)}</div>
                        <div className="mt-1 text-slate-400">{member.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        {member.role === "OFFICER" ? "Officer" : "Field Worker"}
                      </td>
                      <td className="px-6 py-4">
                        {member.role === "FIELD_WORKER" ? (
                          <select
                            value={member.officer || ""}
                            disabled={savingId === member.id}
                            onChange={(event) =>
                              updateStaff(
                                member.id,
                                { officer: event.target.value || null },
                                "Reporting relationship updated.",
                              )
                            }
                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                          >
                            <option value="">Not assigned</option>
                            {member.officer &&
                              !officers.some(
                                (officer) => String(officer.id) === String(member.officer),
                              ) && (
                                <option value={member.officer}>
                                  {member.officer_name || "Inactive Officer"}
                                </option>
                              )}
                            {officers.map((officer) => (
                              <option key={officer.id} value={officer.id}>
                                {officer.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={member.is_active ? "text-emerald-300" : "text-rose-300"}>
                          {member.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          disabled={savingId === member.id}
                          onClick={() =>
                            updateStaff(
                              member.id,
                              { is_active: !member.is_active },
                              `Account ${member.is_active ? "deactivated" : "activated"}.`,
                            )
                          }
                          className="rounded-lg border border-slate-700 px-3 py-2 font-semibold hover:bg-slate-800 disabled:opacity-60"
                        >
                          {member.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default AdminStaff;
