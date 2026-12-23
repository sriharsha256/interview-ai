import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    title: 'Resume match score',
    text: 'See exactly how well your resume matches a job description, with matched skills and skill gaps listed clearly.',
  },
  {
    title: 'Likely interview questions',
    text: 'Technical and behavioral questions based on the role and your resume — each with why it is asked and a hint.',
  },
  {
    title: 'Personalised prep plan',
    text: 'A step-by-step plan that tells you what to learn first, so you stop guessing and start preparing.',
  },
  {
    title: 'Saved reports',
    text: 'Every analysis is saved to your account. Revisit old reports, compare scores, or export one as a printable file.',
  },
];

const STEPS = [
  'Create a free account and log in.',
  'Enter the target role and paste the job description.',
  'Paste your resume text or upload it as a PDF (up to 3 MB).',
  'Get your score, skill gaps, questions and prep plan in seconds.',
];

export default function Home() {
  const { user } = useAuth();

  return (
    <main>
      <section className="hero">
        <p className="eyebrow">AI-powered interview preparation</p>
        <h1>Walk into your interview knowing exactly what to prepare.</h1>
        <p className="hero-subtitle">
          Interview AI compares your resume with a job description using Google Gemini,
          then gives you a match score, your skill gaps, likely questions and a personalised
          preparation plan.
        </p>
        <div className="hero-actions">
          <Link to={user ? '/reports/new' : '/register'} className="btn btn-primary btn-large">
            {user ? 'Start a new analysis' : 'Analyse my resume — free'}
          </Link>
          {!user && <Link to="/login" className="btn btn-secondary btn-large">Log in</Link>}
        </div>
      </section>

      <section className="section">
        <h2>What you get</h2>
        <div className="feature-grid">
          {FEATURES.map((feature) => (
            <article key={feature.title} className="card">
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map((step, index) => (
            <li key={step}>
              <span className="step-number">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="muted">
          No Gemini API key configured? The app automatically uses its built-in local
          analyzer, so it still works end-to-end for demos.
        </p>
      </section>
    </main>
  );
}
