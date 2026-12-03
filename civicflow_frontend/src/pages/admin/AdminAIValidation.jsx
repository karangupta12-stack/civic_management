import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";

const FILTER_OPTIONS = ["PENDING", "ANALYZED", "ALL"];
const AI_CATEGORY_OPTIONS = [
  "Pothole",
  "Garbage",
  "Water Leakage",
  "Broken Streetlight",
  "Drainage",
  "Road Damage",
  "Sewage",
  "Other",
];
const PRIORITY_OPTIONS = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

const styles = `
  * { box-sizing: border-box; }

  .ai-validation-page {
    min-height: 100vh;
    background:
      radial-gradient(circle at top left, rgba(14, 165, 233, 0.16), transparent 30%),
      radial-gradient(circle at top right, rgba(249, 115, 22, 0.12), transparent 28%),
      linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%);
    color: #0f172a;
    padding: 32px 20px 48px;
  }

  .ai-validation-shell {
    max-width: 1380px;
    margin: 0 auto;
  }

  .ai-validation-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 20px;
    margin-bottom: 28px;
    flex-wrap: wrap;
  }

  .ai-validation-kicker {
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

  .ai-validation-title {
    margin: 14px 0 8px;
    font-size: clamp(2rem, 4vw, 3.6rem);
    line-height: 0.96;
    font-weight: 800;
    letter-spacing: -0.04em;
  }

  .ai-validation-subtitle {
    max-width: 760px;
    margin: 0;
    color: #475569;
    font-size: 15px;
    line-height: 1.6;
  }

  .ai-validation-back {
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

  .ai-validation-back:hover {
    transform: translateY(-1px);
    box-shadow: 0 16px 36px rgba(15, 23, 42, 0.2);
  }

  .ai-stats-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 24px;
  }

  .ai-stat-card {
    padding: 22px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.88);
    border: 1px solid rgba(148, 163, 184, 0.2);
    box-shadow: 0 18px 50px rgba(148, 163, 184, 0.12);
    backdrop-filter: blur(8px);
  }

  .ai-stat-label {
    margin-bottom: 10px;
    font-size: 12px;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .ai-stat-value {
    font-size: 38px;
    line-height: 1;
    font-weight: 800;
    letter-spacing: -0.05em;
    margin-bottom: 8px;
  }

  .ai-stat-note {
    color: #475569;
    font-size: 13px;
    line-height: 1.5;
  }

  .ai-toolbar {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 24px;
    margin-bottom: 24px;
    border-radius: 28px;
    background: rgba(255, 255, 255, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.2);
    box-shadow: 0 24px 80px rgba(30, 41, 59, 0.08);
    flex-wrap: wrap;
  }

  .ai-search {
    flex: 1 1 360px;
    min-width: 240px;
  }

  .ai-search-input {
    width: 100%;
    padding: 14px 16px;
    border: 1px solid #cbd5e1;
    border-radius: 18px;
    background: #fff;
    font-size: 14px;
    color: #0f172a;
    outline: none;
    transition: border-color 0.18s ease, box-shadow 0.18s ease;
  }

  .ai-search-input:focus,
  .ai-select:focus,
  .ai-input:focus {
    border-color: #0ea5e9;
    box-shadow: 0 0 0 4px rgba(14, 165, 233, 0.12);
  }

  .ai-filter-group {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .ai-filter-btn {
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

  .ai-filter-btn.active {
    color: #fff;
    border-color: #0f172a;
    background: #0f172a;
  }

  .ai-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
    gap: 20px;
  }

  .ai-card {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 28px;
    background: rgba(255, 255, 255, 0.92);
    border: 1px solid rgba(148, 163, 184, 0.2);
    box-shadow: 0 24px 80px rgba(30, 41, 59, 0.08);
  }

  .ai-card-media {
    position: relative;
    height: 220px;
    background: linear-gradient(135deg, #dbeafe 0%, #e2e8f0 100%);
    overflow: hidden;
  }

  .ai-card-media img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .ai-card-empty {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #64748b;
    font-size: 14px;
    font-weight: 700;
  }

  .ai-card-status {
    position: absolute;
    top: 16px;
    left: 16px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.82);
    color: #f8fafc;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .ai-card-body {
    padding: 22px;
    display: grid;
    gap: 18px;
  }

  .ai-card-id {
    font-size: 13px;
    font-weight: 800;
    color: #0ea5e9;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .ai-card-title {
    margin: 6px 0 0;
    font-size: 24px;
    line-height: 1.05;
    font-weight: 800;
    letter-spacing: -0.03em;
  }

  .ai-card-text {
    margin: 10px 0 0;
    color: #475569;
    font-size: 14px;
    line-height: 1.65;
  }

  .ai-chip-row {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .ai-chip {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    border-radius: 999px;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    color: #1d4ed8;
    font-size: 12px;
    font-weight: 700;
  }

  .ai-panel {
    padding: 16px;
    border-radius: 22px;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
  }

  .ai-panel-label {
    margin-bottom: 12px;
    color: #64748b;
    font-size: 12px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  .ai-panel-value {
    font-size: 20px;
    font-weight: 800;
    color: #0f172a;
  }

  .ai-panel-note {
    margin-top: 6px;
    color: #475569;
    font-size: 13px;
    line-height: 1.55;
  }

  .ai-form-grid {
    display: grid;
    gap: 12px;
  }

  .ai-field {
    display: grid;
    gap: 8px;
  }

  .ai-field-label {
    color: #334155;
    font-size: 13px;
    font-weight: 700;
  }

  .ai-select,
  .ai-input {
    width: 100%;
    padding: 12px 14px;
    border: 1px solid #cbd5e1;
    border-radius: 16px;
    background: #fff;
    color: #0f172a;
    font-size: 14px;
    outline: none;
    transition: border-color 0.18s ease, box-shadow 0.18s ease;
  }

  .ai-actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
  }

  .ai-button {
    border: none;
    border-radius: 16px;
    padding: 12px 16px;
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
    transition: transform 0.18s ease, opacity 0.18s ease;
  }

  .ai-button:hover {
    transform: translateY(-1px);
  }

  .ai-button:disabled {
    opacity: 0.55;
    cursor: not-allowed;
    transform: none;
  }

  .ai-button.primary {
    background: #0f172a;
    color: #fff;
  }

  .ai-button.secondary {
    background: #eff6ff;
    color: #1d4ed8;
    border: 1px solid #bfdbfe;
  }

  .ai-state {
    padding: 84px 24px;
    text-align: center;
  }

  .ai-state-card {
    max-width: 540px;
    margin: 0 auto;
    padding: 32px;
    border-radius: 28px;
    background: rgba(255, 255, 255, 0.92);
    border: 1px solid rgba(148, 163, 184, 0.2);
    box-shadow: 0 24px 80px rgba(30, 41, 59, 0.08);
  }

  .ai-state-title {
    margin: 0 0 10px;
    font-size: 28px;
    font-weight: 800;
    letter-spacing: -0.03em;
  }

  .ai-state-text {
    margin: 0;
    color: #475569;
    line-height: 1.6;
    font-size: 15px;
  }

  .ai-toast {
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
    .ai-stats-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 700px) {
    .ai-validation-page {
      padding: 20px 12px 36px;
    }

    .ai-stats-grid {
      grid-template-columns: 1fr;
    }

    .ai-toolbar {
      padding: 18px;
    }

    .ai-validation-back {
      width: 100%;
      justify-content: center;
    }

    .ai-actions {
      flex-direction: column;
    }
  }
`;

const normalizeIssues = (payload) => {
  const list = Array.isArray(payload) ? payload : payload?.results || [];

  return list.map((issue) => ({
    ...issue,
    title: issue.title || "Untitled issue",
    description: issue.description || "No description provided.",
    priority: issue.priority || "MEDIUM",
    reporter_name: issue.reporter_name || "Unknown reporter",
    ai_classification: issue.ai_classification || "",
    ai_confidence_score:
      issue.ai_confidence_score === null || issue.ai_confidence_score === undefined
        ? null
        : Number(issue.ai_confidence_score),
  }));
};

const createDraftMap = (issues) =>
  Object.fromEntries(
    issues.map((issue) => [
      issue.id,
      {
        category: issue.ai_classification || "",
        confidence:
          issue.ai_confidence_score === null || issue.ai_confidence_score === undefined
            ? ""
            : String(issue.ai_confidence_score),
        priority: issue.priority || "MEDIUM",
      },
    ]),
  );

const hasAIResult = (issue) =>
  Boolean(issue.ai_classification) ||
  issue.ai_confidence_score === 0 ||
  issue.ai_confidence_score !== null;

const formatConfidence = (value) => {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return "Not available";
  }

  const normalizedValue = numericValue <= 1 ? numericValue * 100 : numericValue;
  return `${normalizedValue.toFixed(normalizedValue >= 10 ? 0 : 1)}%`;
};

const AdminAIValidation = () => {
  const navigate = useNavigate();
  const userRole = localStorage.getItem("userRole");
  const isAdminOrOfficer = userRole === "ADMIN" || userRole === "OFFICER";

  const [issues, setIssues] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("PENDING");
  const [savingId, setSavingId] = useState(null);
  const [clearingId, setClearingId] = useState(null);
  const [toast, setToast] = useState("");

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

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/issues/");
      const normalizedIssues = normalizeIssues(response.data);
      setIssues(normalizedIssues);
      setDrafts(createDraftMap(normalizedIssues));
    } catch (fetchError) {
      console.error("Error loading AI validation board:", fetchError);
      setError("We couldn't load issues for AI validation right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdminOrOfficer) {
      setLoading(false);
      return;
    }

    fetchIssues();
  }, [fetchIssues, isAdminOrOfficer]);

  const stats = useMemo(
    () => ({
      total: issues.length,
      pending: issues.filter((issue) => !hasAIResult(issue)).length,
      analyzed: issues.filter((issue) => hasAIResult(issue)).length,
      highConfidence: issues.filter((issue) => {
        const confidence = Number(issue.ai_confidence_score);
        return Number.isFinite(confidence) && confidence >= 0.8;
      }).length,
    }),
    [issues],
  );

  const filteredIssues = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return issues.filter((issue) => {
      const issueHasAI = hasAIResult(issue);
      const matchesFilter =
        filter === "ALL" ||
        (filter === "PENDING" && !issueHasAI) ||
        (filter === "ANALYZED" && issueHasAI);
      const matchesSearch =
        !query ||
        String(issue.id).toLowerCase().includes(query) ||
        issue.title.toLowerCase().includes(query) ||
        issue.description.toLowerCase().includes(query) ||
        issue.reporter_name.toLowerCase().includes(query) ||
        issue.ai_classification.toLowerCase().includes(query);

      return matchesFilter && matchesSearch;
    });
  }, [filter, issues, searchTerm]);

  const updateDraftField = (issueId, field, value) => {
    setDrafts((currentDrafts) => ({
      ...currentDrafts,
      [issueId]: {
        ...currentDrafts[issueId],
        [field]: value,
      },
    }));
  };

  const syncIssueAndDraft = (updatedIssue) => {
    setIssues((currentIssues) =>
      currentIssues.map((issue) => (issue.id === updatedIssue.id ? updatedIssue : issue)),
    );
    setDrafts((currentDrafts) => ({
      ...currentDrafts,
      [updatedIssue.id]: {
        category: updatedIssue.ai_classification || "",
        confidence:
          updatedIssue.ai_confidence_score === null || updatedIssue.ai_confidence_score === undefined
            ? ""
            : String(updatedIssue.ai_confidence_score),
        priority: updatedIssue.priority || "MEDIUM",
      },
    }));
  };

  const handleSaveAIResult = async (issueId) => {
    const draft = drafts[issueId] || { category: "", confidence: "", priority: "MEDIUM" };

    if (!draft.category.trim()) {
      setToast("Choose an AI category before saving.");
      return;
    }

    const confidenceValue =
      draft.confidence === "" ? null : Number(draft.confidence);

    if (draft.confidence !== "" && !Number.isFinite(confidenceValue)) {
      setToast("Confidence should be a valid number.");
      return;
    }

    setSavingId(issueId);

    try {
      const response = await api.post(`/issues/${issueId}/update-ai-result/`, {
        category: draft.category.trim(),
        confidence: confidenceValue,
        priority: draft.priority,
      });
      const updatedIssue = normalizeIssues([response.data])[0];
      syncIssueAndDraft(updatedIssue);
      setToast(`AI result saved for issue #${issueId}.`);
    } catch (saveError) {
      console.error("Failed to save AI result:", saveError);
      setToast(`Couldn't save AI result for issue #${issueId}.`);
    } finally {
      setSavingId(null);
    }
  };

  const handleClearAIResult = async (issueId) => {
    const issue = issues.find((item) => item.id === issueId);
    if (!issue) {
      return;
    }

    setClearingId(issueId);

    try {
      const response = await api.post(`/issues/${issueId}/update-ai-result/`, {
        category: "",
        confidence: null,
        priority: issue.priority,
      });
      const updatedIssue = normalizeIssues([response.data])[0];
      syncIssueAndDraft(updatedIssue);
      setToast(`AI result cleared for issue #${issueId}.`);
    } catch (clearError) {
      console.error("Failed to clear AI result:", clearError);
      setToast(`Couldn't clear AI result for issue #${issueId}.`);
    } finally {
      setClearingId(null);
    }
  };

  if (!isAdminOrOfficer) {
    return (
      <>
        <style>{styles}</style>
        <div className="ai-validation-page">
          <div className="ai-validation-shell ai-state">
            <div className="ai-state-card">
              <h1 className="ai-state-title">Access restricted</h1>
              <p className="ai-state-text">
                This page is available only to Super Admin and officer accounts.
              </p>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (loading) {
    return (
      <>
        <style>{styles}</style>
        <div className="ai-validation-page">
          <div className="ai-validation-shell ai-state">
            <div className="ai-state-card">
              <h1 className="ai-state-title">Loading AI validation board</h1>
              <p className="ai-state-text">
                Pulling live issues, AI drafts, and the queue that still needs review.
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
        <div className="ai-validation-page">
          <div className="ai-validation-shell ai-state">
            <div className="ai-state-card">
              <h1 className="ai-state-title">AI board unavailable</h1>
              <p className="ai-state-text">{error}</p>
              <button className="ai-button primary" onClick={fetchIssues} style={{ marginTop: "18px" }}>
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
      <div className="ai-validation-page">
        <div className="ai-validation-shell">
          <header className="ai-validation-header">
            <div>
              <div className="ai-validation-kicker">Human in the loop</div>
              <h1 className="ai-validation-title">AI validation board</h1>
              <p className="ai-validation-subtitle">
                Review AI-generated civic issue labels, adjust confidence and priority, and save the
                approved result back to the issue record.
              </p>
            </div>
            <button className="ai-validation-back" onClick={() => navigate("/admin/AdminDashboard")}>
              <span>&lt;-</span>
              Back to dashboard
            </button>
          </header>

          <section className="ai-stats-grid">
            <article className="ai-stat-card">
              <div className="ai-stat-label">Total issues</div>
              <div className="ai-stat-value">{stats.total}</div>
              <div className="ai-stat-note">Every issue currently available to Super Admin review.</div>
            </article>
            <article className="ai-stat-card">
              <div className="ai-stat-label">Pending AI review</div>
              <div className="ai-stat-value" style={{ color: "#f59e0b" }}>{stats.pending}</div>
              <div className="ai-stat-note">Issues that still do not have a saved AI result.</div>
            </article>
            <article className="ai-stat-card">
              <div className="ai-stat-label">Analyzed</div>
              <div className="ai-stat-value" style={{ color: "#0ea5e9" }}>{stats.analyzed}</div>
              <div className="ai-stat-note">Issues that already have classification or confidence.</div>
            </article>
            <article className="ai-stat-card">
              <div className="ai-stat-label">High confidence</div>
              <div className="ai-stat-value" style={{ color: "#10b981" }}>{stats.highConfidence}</div>
              <div className="ai-stat-note">Saved AI scores at 80% confidence or higher.</div>
            </article>
          </section>

          <section className="ai-toolbar">
            <div className="ai-search">
              <input
                className="ai-search-input"
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by issue ID, title, reporter, or AI category"
              />
            </div>
            <div className="ai-filter-group">
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`ai-filter-btn${filter === option ? " active" : ""}`}
                  onClick={() => setFilter(option)}
                >
                  {option === "ALL" ? "All" : option === "PENDING" ? "Pending" : "Analyzed"}
                </button>
              ))}
            </div>
          </section>

          {filteredIssues.length === 0 ? (
            <div className="ai-state">
              <div className="ai-state-card">
                <h2 className="ai-state-title">No matching issues</h2>
                <p className="ai-state-text">
                  Try a broader search or switch the filter to view the full AI review queue again.
                </p>
              </div>
            </div>
          ) : (
            <section className="ai-grid">
              {filteredIssues.map((issue) => {
                const draft = drafts[issue.id] || {
                  category: "",
                  confidence: "",
                  priority: issue.priority || "MEDIUM",
                };
                const issueHasAI = hasAIResult(issue);

                return (
                  <article key={issue.id} className="ai-card">
                    <div className="ai-card-media">
                      {issue.image ? (
                        <img src={issue.image} alt={issue.title} />
                      ) : (
                        <div className="ai-card-empty">No issue image uploaded</div>
                      )}
                      <div className="ai-card-status">
                        {issueHasAI ? "AI analyzed" : "Pending review"}
                      </div>
                    </div>

                    <div className="ai-card-body">
                      <div>
                        <div className="ai-card-id">Issue #{issue.id}</div>
                        <h2 className="ai-card-title">{issue.title}</h2>
                        <p className="ai-card-text">{issue.description}</p>
                      </div>

                      <div className="ai-chip-row">
                        <span className="ai-chip">Reporter: {issue.reporter_name}</span>
                        <span className="ai-chip">Priority: {issue.priority}</span>
                      </div>

                      <div className="ai-panel">
                        <div className="ai-panel-label">Saved AI result</div>
                        <div className="ai-panel-value">
                          {issue.ai_classification || "No AI category saved yet"}
                        </div>
                        <div className="ai-panel-note">
                          Confidence: {formatConfidence(issue.ai_confidence_score)}
                        </div>
                      </div>

                      <div className="ai-form-grid">
                        <div className="ai-field">
                          <label className="ai-field-label" htmlFor={`ai-category-${issue.id}`}>
                            AI category
                          </label>
                          <select
                            id={`ai-category-${issue.id}`}
                            className="ai-select"
                            value={draft.category}
                            onChange={(event) => updateDraftField(issue.id, "category", event.target.value)}
                          >
                            <option value="">Select category</option>
                            {AI_CATEGORY_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="ai-field">
                          <label className="ai-field-label" htmlFor={`ai-confidence-${issue.id}`}>
                            Confidence score
                          </label>
                          <input
                            id={`ai-confidence-${issue.id}`}
                            className="ai-input"
                            type="number"
                            min="0"
                            max="1"
                            step="0.01"
                            value={draft.confidence}
                            onChange={(event) => updateDraftField(issue.id, "confidence", event.target.value)}
                            placeholder="0.95"
                          />
                        </div>

                        <div className="ai-field">
                          <label className="ai-field-label" htmlFor={`ai-priority-${issue.id}`}>
                            Recommended priority
                          </label>
                          <select
                            id={`ai-priority-${issue.id}`}
                            className="ai-select"
                            value={draft.priority}
                            onChange={(event) => updateDraftField(issue.id, "priority", event.target.value)}
                          >
                            {PRIORITY_OPTIONS.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="ai-actions">
                        <button
                          type="button"
                          className="ai-button primary"
                          disabled={savingId === issue.id}
                          onClick={() => handleSaveAIResult(issue.id)}
                        >
                          {savingId === issue.id ? "Saving..." : "Save AI result"}
                        </button>
                        <button
                          type="button"
                          className="ai-button secondary"
                          disabled={clearingId === issue.id}
                          onClick={() => handleClearAIResult(issue.id)}
                        >
                          {clearingId === issue.id ? "Clearing..." : "Clear AI result"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </div>

        {toast ? <div className="ai-toast">{toast}</div> : null}
      </div>
    </>
  );
};

export default AdminAIValidation;
