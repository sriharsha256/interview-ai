import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../services/api';
import ScoreRing from '../components/ScoreRing';
import SkillChips from '../components/SkillChips';
import QuestionAccordion from '../components/QuestionAccordion';

function scoreMessage(score) {
  if (score >= 70) return 'Strong match — focus on polishing your answers and project stories.';
  if (score >= 40) return 'Decent match — closing the skill gaps below will raise your chances a lot.';
  return 'Big gaps for this role right now — use the prep plan below and re-check your score after learning.';
}

export default function ReportDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    async function loadReport() {
      try {
        const data = await api.getReport(id);
        setReport(data.report);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadReport();
  }, [id]);

  async function handleExport() {
    setExporting(true);
    setError('');
    try {
      await api.exportReport(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete the report for "${report.targetRole}"? This cannot be undone.`)) return;
    try {
      await api.deleteReport(id);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <main className="page"><p className="state-message">Loading your report…</p></main>;
  if (!report) {
    return (
      <main className="page">
        <div className="card empty-state">
          <h1>Report not found</h1>
          <p className="muted">{error || 'This report does not exist or belongs to another account.'}</p>
          <Link to="/dashboard" className="btn btn-primary">Back to my reports</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Interview report</p>
          <h1>{report.targetRole}</h1>
          <p className="muted">
            Generated {new Date(report.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            {' '}· Engine: {report.engine === 'gemini' ? 'Google Gemini AI' : 'Local analyzer (fallback)'}
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Exporting…' : 'Export report'}
          </button>
          <button type="button" className="btn btn-danger-ghost" onClick={handleDelete}>Delete</button>
        </div>
      </div>

      {error && <p className="alert alert-error" role="alert">{error}</p>}

      <section className="card score-card">
        <ScoreRing score={report.matchScore} />
        <div>
          <h2>Resume match score</h2>
          <p>{scoreMessage(report.matchScore)}</p>
          <p className="muted">
            {report.matchedSkills.length} matched skills · {report.missingSkills.length} skill gaps
            {' '}· {report.technicalQuestions.length + report.behavioralQuestions.length} practice questions
          </p>
        </div>
      </section>

      <div className="two-column">
        <section className="card">
          <h2>Matched skills</h2>
          <p className="muted">Skills the job wants that your resume already shows.</p>
          <SkillChips skills={report.matchedSkills} variant="matched" emptyText="No matched skills detected yet." />
        </section>
        <section className="card">
          <h2>Skill gaps</h2>
          <p className="muted">Skills in the job description missing from your resume.</p>
          <SkillChips skills={report.missingSkills} variant="missing" emptyText="No skill gaps — your resume covers the listed skills." />
        </section>
      </div>

      <section className="card section-card">
        <h2>Technical questions</h2>
        <p className="muted">Click a question to see why it is asked and a hint for answering.</p>
        <QuestionAccordion questions={report.technicalQuestions} />
      </section>

      <section className="card section-card">
        <h2>Behavioral questions</h2>
        <p className="muted">Prepare short STAR stories (Situation, Task, Action, Result) for these.</p>
        <QuestionAccordion questions={report.behavioralQuestions} />
      </section>

      <section className="card section-card">
        <h2>Your preparation plan</h2>
        <ol className="prep-plan">
          {report.preparationPlan.map((step, index) => (
            <li key={`${step.title}-${index}`}>
              <span className="step-number">{index + 1}</span>
              <div>
                <h3>{step.title}{step.duration ? <span className="duration"> · {step.duration}</span> : null}</h3>
                {step.description && <p className="muted">{step.description}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="page-footer-actions">
        <Link to="/reports/new" className="btn btn-primary">Run another analysis</Link>
        <Link to="/dashboard" className="btn btn-secondary">Back to my reports</Link>
      </div>
    </main>
  );
}
