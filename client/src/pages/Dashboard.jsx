import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

export default function Dashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    async function loadReports() {
      try {
        const data = await api.listReports();
        setReports(data.reports);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  async function handleDelete(report) {
    const confirmed = window.confirm(`Delete the report for "${report.targetRole}"? This cannot be undone.`);
    if (!confirmed) return;
    setDeletingId(report._id);
    try {
      await api.deleteReport(report._id);
      setReports((current) => current.filter((item) => item._id !== report._id));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1>My reports</h1>
          <p className="muted">Hi {user?.name?.split(' ')[0]}, here are your saved interview analyses.</p>
        </div>
        <Link to="/reports/new" className="btn btn-primary">+ New analysis</Link>
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      {loading ? (
        <p className="state-message">Loading your reports…</p>
      ) : reports.length === 0 ? (
        <div className="card empty-state">
          <h2>No reports yet</h2>
          <p className="muted">Run your first analysis to see your resume match score, skill gaps and likely interview questions.</p>
          <Link to="/reports/new" className="btn btn-primary">Analyse my resume</Link>
        </div>
      ) : (
        <div className="report-grid">
          {reports.map((report) => (
            <article key={report._id} className="card report-card">
              <div className="report-card-top">
                <h2>{report.targetRole}</h2>
                <span className={`score-badge${report.matchScore >= 70 ? ' good' : report.matchScore >= 40 ? ' mid' : ' low'}`}>
                  {report.matchScore}/100
                </span>
              </div>
              <p className="muted">
                {formatDate(report.createdAt)} · {report.engine === 'gemini' ? 'Gemini AI' : 'Local analyzer'}
              </p>
              <p className="report-card-meta">
                {report.matchedSkills.length} matched skills · {report.missingSkills.length} skill gaps
              </p>
              <div className="report-card-actions">
                <Link to={`/reports/${report._id}`} className="btn btn-secondary btn-small">View report</Link>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-small"
                  disabled={deletingId === report._id}
                  onClick={() => handleDelete(report)}
                >
                  {deletingId === report._id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
