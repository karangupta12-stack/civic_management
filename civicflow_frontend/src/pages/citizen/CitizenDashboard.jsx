import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axios";

const getCurrentUserId = () => {
  const token = localStorage.getItem("accessToken");

  if (!token) {
    return null;
  }

  try {
    const payloadSegment = token.split(".")[1];
    const normalizedPayload = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
    const paddedPayload = normalizedPayload.padEnd(
      normalizedPayload.length + ((4 - (normalizedPayload.length % 4)) % 4),
      "="
    );
    const payload = JSON.parse(atob(paddedPayload));

    return payload.user_id != null ? String(payload.user_id) : null;
  } catch (error) {
    console.error("Failed to parse access token:", error);
    return null;
  }
};

const CitizenDashboard = () => {
  const [myIssues, setMyIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0 });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMyIssues = async () => {
      try {
        const response = await api.get("/issues/");
        const currentUserId = getCurrentUserId();
        const issues = currentUserId
          ? response.data.filter((issue) => String(issue.reporter) === currentUserId)
          : response.data;

        setMyIssues(issues);

        setStats({
          total: issues.length,
          open: issues.filter(i => i.status === 'OPEN' || i.status === 'PENDING').length,
          inProgress: issues.filter(i => i.status === 'IN_PROGRESS').length,
          resolved: issues.filter(i => i.status === 'RESOLVED').length
        });

        setLoading(false);
      } catch (err) {
        console.error("Error fetching issues:", err);
        setLoading(false);
      }
    };

    fetchMyIssues();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    navigate("/login");
  };

  const getStatusColor = (status) => {
    const colors = {
      'RESOLVED': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      'IN_PROGRESS': 'bg-sky-50 text-sky-700 border-sky-200',
      'OPEN': 'bg-amber-50 text-amber-700 border-amber-200',
      'PENDING': 'bg-orange-50 text-orange-700 border-orange-200',
      'REJECTED': 'bg-rose-50 text-rose-700 border-rose-200'
    };
    return colors[status] || 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const getDisplayStatus = (status) => {
    const map = {
      'IN_PROGRESS': 'In Progress',
      'OPEN': 'Open',
      'RESOLVED': 'Resolved',
      'REJECTED': 'Rejected',
      'PENDING': 'Pending'
    };
    return map[status] || status;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-600 text-lg font-medium">Loading your reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="bg-slate-900 text-white w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-bold shadow-sm">
                CF
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">My Dashboard</h1>
                <p className="text-sm text-slate-500">Track and manage your civic reports</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-lg font-medium transition shadow-sm"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-500 text-sm font-medium">Total Reports</p>
              <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                <span className="text-xl">📋</span>
              </div>
            </div>
            <p className="text-3xl font-bold text-slate-900">{stats.total}</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-500 text-sm font-medium">Open</p>
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <span className="text-xl">🔔</span>
              </div>
            </div>
            <p className="text-3xl font-bold text-amber-600">{stats.open}</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-500 text-sm font-medium">In Progress</p>
              <div className="w-10 h-10 bg-sky-100 rounded-lg flex items-center justify-center">
                <span className="text-xl">⚙️</span>
              </div>
            </div>
            <p className="text-3xl font-bold text-sky-600">{stats.inProgress}</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-500 text-sm font-medium">Resolved</p>
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                <span className="text-xl">✅</span>
              </div>
            </div>
            <p className="text-3xl font-bold text-emerald-600">{stats.resolved}</p>
          </div>
        </div>

        {/* Call to Action */}
        <div className="bg-slate-900 rounded-2xl shadow-lg p-8 sm:p-10 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-slate-800 rounded-full -mr-32 -mt-32 opacity-50"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-slate-800 rounded-full -ml-24 -mb-24 opacity-50"></div>
          
          <div className="relative z-10 text-center">
            <div className="inline-flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-full text-slate-300 text-sm font-medium mb-4">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
              Report Active Issues
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
              Notice something wrong in your area?
            </h2>
            <p className="text-slate-300 mb-8 max-w-2xl mx-auto text-lg">
              Help improve your community by reporting civic issues with photos and GPS location
            </p>
            <Link to="/citizen/report">
              <button className="bg-white hover:bg-slate-50 text-slate-900 px-8 py-4 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200 inline-flex items-center gap-3">
                <span className="text-2xl">+</span>
                Report New Issue
                <span className="text-xl">→</span>
              </button>
            </Link>
          </div>
        </div>

        {/* My Issues Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">My Reports</h3>
              <p className="text-slate-500 text-sm mt-1">All issues you've reported</p>
            </div>
            {myIssues.length > 0 && (
              <span className="bg-slate-100 text-slate-700 px-4 py-2 rounded-full text-sm font-semibold">
                {myIssues.length} {myIssues.length === 1 ? 'Report' : 'Reports'}
              </span>
            )}
          </div>

          {myIssues.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {myIssues.map((issue) => (
                <div 
                  key={issue.id}
                  className="bg-slate-50 rounded-xl border border-slate-200 p-5 hover:shadow-md hover:border-slate-300 transition-all duration-200"
                >
                  <div className="flex justify-between items-start mb-4">
                    <h4 className="text-base font-bold text-slate-900 flex-1 mr-2 line-clamp-2 leading-snug">
                      {issue.title}
                    </h4>
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${getStatusColor(issue.status)}`}>
                      {getDisplayStatus(issue.status)}
                    </span>
                  </div>

                  <p className="text-slate-600 text-sm mb-5 line-clamp-3 leading-relaxed">
                    {issue.description}
                  </p>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>📅</span>
                      <span>{issue.created_at ? new Date(issue.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recent'}</span>
                    </div>
                    <Link to={`/citizen/issue/${issue.id}`}>
                      <button className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2">
                        View Details
                        <span>→</span>
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-slate-100 rounded-full mb-6">
                <span className="text-4xl">📝</span>
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-3">No Reports Yet</h3>
              <p className="text-slate-500 mb-8 max-w-md mx-auto leading-relaxed">
                Start making a difference in your community by reporting your first civic issue
              </p>
              <Link to="/citizen/report">
                <button className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3 rounded-xl font-semibold transition shadow-sm inline-flex items-center gap-2">
                  Report First Issue
                  <span>→</span>
                </button>
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-slate-500 text-sm">
            © 2024 CivicFlow · Making communities better, one report at a time
          </p>
        </div>
      </footer>
    </div>
  );
};

export default CitizenDashboard;
