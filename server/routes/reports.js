const express = require('express');
const mongoose = require('mongoose');
const InterviewReport = require('../models/InterviewReport');
const { protect } = require('../middleware/auth');
const { uploadResume } = require('../middleware/upload');
const { analyzeInterview } = require('../services/analyzer');
const { extractPdfText } = require('../services/pdfParser');
const { buildReportHtml } = require('../services/reportExporter');

const router = express.Router();

// Every report route requires a logged-in user.
router.use(protect);

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

// Load a report only if it belongs to the current user (ownership check).
async function findOwnReport(req) {
  if (!mongoose.isValidObjectId(req.params.id)) return null;
  return InterviewReport.findOne({ _id: req.params.id, user: req.user._id });
}

/**
 * POST /api/reports — create a report.
 * Accepts multipart/form-data (with optional `resumeFile` PDF) or JSON.
 * Fields: targetRole, jobDescription, resumeText (paste) and/or resumeFile.
 */
router.post('/', uploadResume.single('resumeFile'), async (req, res, next) => {
  try {
    const targetRole = (req.body.targetRole || '').trim();
    const jobDescription = (req.body.jobDescription || '').trim();
    let resumeText = (req.body.resumeText || '').trim();

    if (!targetRole) throw badRequest('Target role is required');
    if (jobDescription.length < 30) {
      throw badRequest('Please paste a fuller job description (at least 30 characters)');
    }

    if (req.file) {
      try {
        const pdfText = await extractPdfText(req.file.buffer);
        if (pdfText.length < 30) {
          throw badRequest('Could not read text from that PDF. Please paste your resume text instead.');
        }
        resumeText = pdfText;
      } catch (error) {
        if (error.statusCode) throw error;
        throw badRequest('Could not parse that PDF file. Please upload a valid text-based PDF or paste your resume.');
      }
    }

    if (resumeText.length < 30) {
      throw badRequest('Please paste your resume text or upload a resume PDF');
    }

    // Gemini when a key is configured, local fallback otherwise (see services/analyzer.js).
    const analysis = await analyzeInterview({ targetRole, jobDescription, resumeText });

    const report = await InterviewReport.create({
      user: req.user._id,
      targetRole,
      jobDescription,
      resumeText,
      ...analysis,
    });

    return res.status(201).json({ report });
  } catch (error) {
    return next(error);
  }
});

// GET /api/reports — list my reports (summary fields, newest first).
router.get('/', async (req, res, next) => {
  try {
    const reports = await InterviewReport.find({ user: req.user._id })
      .select('targetRole matchScore matchedSkills missingSkills engine createdAt')
      .sort({ createdAt: -1 });
    return res.json({ reports });
  } catch (error) {
    return next(error);
  }
});

// GET /api/reports/:id — one full report.
router.get('/:id', async (req, res, next) => {
  try {
    const report = await findOwnReport(req);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    return res.json({ report });
  } catch (error) {
    return next(error);
  }
});

// DELETE /api/reports/:id — delete one of my reports.
router.delete('/:id', async (req, res, next) => {
  try {
    const report = await findOwnReport(req);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    await report.deleteOne();
    return res.json({ message: 'Report deleted' });
  } catch (error) {
    return next(error);
  }
});

// GET /api/reports/:id/export — download the report as printable HTML.
router.get('/:id/export', async (req, res, next) => {
  try {
    const report = await findOwnReport(req);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    const safeRole = report.targetRole.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="interview-ai-${safeRole || 'report'}.html"`);
    return res.send(buildReportHtml(report));
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
