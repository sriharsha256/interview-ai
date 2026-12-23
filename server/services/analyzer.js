const { analyzeWithGemini } = require('./geminiService');
const { analyzeLocally } = require('./fallbackAnalyzer');

/**
 * Single entry point for report generation.
 * Tries Gemini first when an API key is configured; on any failure (or when
 * no key is set) it uses the local keyword-matching analyzer. The returned
 * `engine` field records which path actually ran.
 */
async function analyzeInterview({ targetRole, jobDescription, resumeText }) {
  if (process.env.GEMINI_API_KEY) {
    try {
      return await analyzeWithGemini({ targetRole, jobDescription, resumeText });
    } catch (error) {
      console.warn(`Gemini analysis failed, using local fallback: ${error.message}`);
    }
  }
  return analyzeLocally({ targetRole, jobDescription, resumeText });
}

module.exports = { analyzeInterview };
