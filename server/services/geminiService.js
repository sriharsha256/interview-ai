/**
 * Google Gemini analyzer.
 *
 * Sends the resume + job description to the Gemini API and asks for strict
 * JSON in exactly the shape the app stores. Uses the built-in fetch
 * (Node 18+), so no extra SDK dependency is needed.
 *
 * Throws on any problem (no key, HTTP error, unparseable JSON) — the caller
 * catches that and falls back to the local analyzer.
 */

function buildPrompt({ targetRole, jobDescription, resumeText }) {
  return `You are an expert interview coach. Compare the candidate's resume with the job description for the target role and produce an interview preparation report.

Target role: ${targetRole}

Job description:
"""
${jobDescription}
"""

Candidate resume:
"""
${resumeText}
"""

Reply with ONLY valid JSON (no markdown, no code fences) in exactly this shape:
{
  "matchScore": <integer 0-100, how well the resume matches the job description>,
  "matchedSkills": [<skills present in both the resume and the job description>],
  "missingSkills": [<important skills in the job description that are missing from the resume>],
  "technicalQuestions": [
    { "question": "...", "whyAsked": "...", "hint": "..." }
  ],
  "behavioralQuestions": [
    { "question": "...", "whyAsked": "...", "hint": "..." }
  ],
  "preparationPlan": [
    { "title": "...", "description": "...", "duration": "..." }
  ]
}

Rules:
- 5 to 7 technical questions, focused on the skills in the job description.
- 4 to 5 behavioral questions tailored to the target role.
- 4 to 6 preparation plan steps, ordered by priority, most important first.
- Keep every string concise and specific to this candidate and role.`;
}

function asStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim());
}

function asQuestions(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item.question === 'string' && item.question.trim())
    .map((item) => ({
      question: item.question.trim(),
      whyAsked: typeof item.whyAsked === 'string' ? item.whyAsked.trim() : '',
      hint: typeof item.hint === 'string' ? item.hint.trim() : '',
    }));
}

function asPlan(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item.title === 'string' && item.title.trim())
    .map((item) => ({
      title: item.title.trim(),
      description: typeof item.description === 'string' ? item.description.trim() : '',
      duration: typeof item.duration === 'string' ? item.duration.trim() : '',
    }));
}

// Validate/normalize whatever the model returned before it touches the DB.
function normalizeReport(raw) {
  const score = Number(raw && raw.matchScore);
  if (!Number.isFinite(score)) throw new Error('Gemini response had no valid matchScore');
  const report = {
    matchScore: Math.max(0, Math.min(100, Math.round(score))),
    matchedSkills: asStringArray(raw.matchedSkills),
    missingSkills: asStringArray(raw.missingSkills),
    technicalQuestions: asQuestions(raw.technicalQuestions),
    behavioralQuestions: asQuestions(raw.behavioralQuestions),
    preparationPlan: asPlan(raw.preparationPlan),
    engine: 'gemini',
  };
  if (report.technicalQuestions.length === 0 || report.preparationPlan.length === 0) {
    throw new Error('Gemini response was missing questions or preparation plan');
  }
  return report;
}

async function analyzeWithGemini({ targetRole, jobDescription, resumeText }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt({ targetRole, jobDescription, resumeText }) }] }],
      generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Gemini API error ${response.status}: ${body.slice(0, 200)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '';
  if (!text.trim()) throw new Error('Gemini API returned an empty response');

  // Strip code fences just in case the model adds them despite instructions.
  const cleaned = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  return normalizeReport(JSON.parse(cleaned));
}

module.exports = { analyzeWithGemini };
