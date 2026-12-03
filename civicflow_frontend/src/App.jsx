import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import PrivateRoutes from "./utils/PrivateRoutes";
import Dashboard from "./pages/Dashboard";
import AdminIssues from "./pages/admin/AdminIssues";
import AdminAIValidation from "./pages/admin/AdminAIValidation";
import AdminStaff from "./pages/admin/AdminStaff";
// Citizen Pages
import CitizenDashboard from "./pages/citizen/CitizenDashboard";
import ReportIssue from "./pages/ReportIssue"; // (Aap isko baad mein citizen folder me move kar sakte ho)
import IssueDetail from "./pages/IssueDetail";

// Admin Pages (Baad me banayenge, filhal old dashboard ko yahan rakh lete hain)
import AdminDashboard from "./pages/admin/AdminDashboard";

import WorkerDashboard from "./pages/worker/WorkerDashboard";
import WorkerTaskUpdate from "./pages/worker/WorkerTaskUpdate";

function App() {
  return (
    <Router>
      <Routes>
        {/* --- PUBLIC ROUTES --- */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* --- PROTECTED ROUTES --- */}
        <Route element={<PrivateRoutes />}>
            
            {/* 🎯 CITIZEN ROUTES */}
            <Route path="/citizen/dashboard" element={<CitizenDashboard />} />
            <Route path="/citizen/report" element={<ReportIssue />} />
            <Route path="/citizen/issue/:id" element={<IssueDetail />} />

            {/* 🎯 ADMIN/OFFICER ROUTES (Aapka item #7 aur #8) */}
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/admin/issue/:id" element={<IssueDetail />} />

            <Route path="/admin/AdminDashboard" element={<AdminDashboard />} />
            <Route path="/admin/AdminIssues" element={<AdminIssues />} />
            <Route path="/admin/staff" element={<AdminStaff />} />


            {/* 🎯 WORKER ROUTES */}
            <Route path="/worker/dashboard" element={<WorkerDashboard />} />
            <Route path="/worker/update/:id" element={<WorkerTaskUpdate />} />

            <Route path="/admin/ai-validation" element={<AdminAIValidation />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;