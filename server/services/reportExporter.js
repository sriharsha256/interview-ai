/**
 * Builds a standalone, printable HTML version of a report for download.
 * (Plain HTML the user can open/print to PDF from the browser — no
 * headless-browser/Puppeteer dependency.)
 */

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function skillList(skills) {
  if (!skills || skills.length === 0) return '<p>None detected.</p>';
  return `<ul>${skills.map((skill) => `<li>${escapeHtml(skill)}</li>`).join('')}</ul>`;
}

function questionList(questions) {
  if (!questions || questions.length === 0) return '<p>None.</p>';
  return `<ol>${questions.map((q) => `
    <li>
      <strong>${escapeHtml(q.question)}</strong>
      ${q.whyAsked ? `<br /><em>Why asked:</em> ${escapeHtml(q.whyAsked)}` : ''}
      ${q.hint ? `<br /><em>Hint:</em> ${escapeHtml(q.hint)}` : ''}
    </li>`).join('')}</ol>`;
}

function buildReportHtml(report) {
  const created = new Date(report.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  });
  const plan = (report.preparationPlan || []).map((step, index) => `
    <li><strong>Step ${index + 1}: ${escapeHtml(step.title)}</strong>
    ${step.duration ? ` (${escapeHtml(step.duration)})` : ''}
    ${step.description ? `<br />${escapeHtml(step.description)}` : ''}</li>`).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Interview AI Report — ${escapeHtml(report.targetRole)}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color: #1a1a2e; max-width: 800px; margin: 40px auto; padding: 0 24px; line-height: 1.6; }
  h1 { font-size: 28px; margin-bottom: 4px; }
  h2 { font-size: 20px; margin-top: 32px; border-bottom: 2px solid #4f46e5; padding-bottom: 6px; }
  .meta { color: #555; }
  .score { font-size: 48px; font-weight: bold; color: #4f46e5; }
  li { margin-bottom: 12px; }
  @media print { body { margin: 0; } }
</style>
</head>
<body>
  <h1>Interview AI — Preparation Report</h1>
  <p class="meta">Target role: <strong>${escapeHtml(report.targetRole)}</strong> · Generated on ${created} · Engine: ${report.engine === 'gemini' ? 'Google Gemini' : 'Local analyzer'}</p>
  <p>Resume match score</p>
  <p class="score">${report.matchScore}/100</p>

  <h2>Matched skills</h2>
  ${skillList(report.matchedSkills)}

  <h2>Skill gaps to close</h2>
  ${skillList(report.missingSkills)}

  <h2>Technical questions</h2>
  ${questionList(report.technicalQuestions)}

  <h2>Behavioral questions</h2>
  ${questionList(report.behavioralQuestions)}

  <h2>Preparation plan</h2>
  <ol>${plan}</ol>
</body>
</html>`;
}

module.exports = { buildReportHtml };
