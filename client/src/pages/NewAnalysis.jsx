import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

const MAX_PDF_BYTES = 3 * 1024 * 1024; // 3 MB, same limit as the server

export default function NewAnalysis() {
  const navigate = useNavigate();
  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null;
    setError('');
    if (!file) {
      setResumeFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a PDF file for your resume.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError('Resume PDF must be 3 MB or smaller.');
      event.target.value = '';
      return;
    }
    setResumeFile(file);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!targetRole.trim()) return setError('Please enter the target role.');
    if (jobDescription.trim().length < 30) return setError('Please paste a fuller job description (at least 30 characters).');
    if (!resumeFile && resumeText.trim().length < 30) {
      return setError('Please paste your resume text or upload a resume PDF.');
    }

    const formData = new FormData();
    formData.append('targetRole', targetRole.trim());
    formData.append('jobDescription', jobDescription.trim());
    if (resumeFile) formData.append('resumeFile', resumeFile);
    else formData.append('resumeText', resumeText.trim());

    setSubmitting(true);
    try {
      const { report } = await api.createReport(formData);
      navigate(`/reports/${report._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
    return undefined;
  }

  return (
    <main className="page page-narrow">
      <h1>New analysis</h1>
      <p className="muted">
        Tell us the role you want, paste the job description, and add your resume.
        We will generate your match score, skill gaps, likely questions and a prep plan.
      </p>

      <form className="card form-card" onSubmit={handleSubmit}>
        {error && <p className="alert alert-error" role="alert">{error}</p>}

        <label>
          Target role
          <input
            type="text"
            required
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. Frontend Developer Intern"
          />
        </label>

        <label>
          Job description
          <textarea
            required
            rows={8}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description here — responsibilities, required skills, qualifications…"
          />
        </label>

        <label>
          Your resume (paste text)
          <textarea
            rows={8}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste your resume text here, or upload a PDF below instead."
            disabled={Boolean(resumeFile)}
          />
        </label>

        <div className="divider"><span>or upload a PDF</span></div>

        <label>
          Resume PDF (max 3 MB)
          <input type="file" accept="application/pdf,.pdf" onChange={handleFileChange} />
        </label>
        {resumeFile && (
          <p className="muted">
            Selected: <strong>{resumeFile.name}</strong> ({(resumeFile.size / 1024).toFixed(0)} KB).
            The PDF will be used instead of the pasted text.
          </p>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Analysing your resume…' : 'Generate my report'}
        </button>
        {submitting && <p className="muted center">This can take a few seconds while the AI reads your resume and the job description.</p>}
      </form>
    </main>
  );
}
