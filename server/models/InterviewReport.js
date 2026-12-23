const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    whyAsked: { type: String, default: '' },
    hint: { type: String, default: '' },
  },
  { _id: false }
);

const prepStepSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    duration: { type: String, default: '' },
  },
  { _id: false }
);

const interviewReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetRole: { type: String, required: true, trim: true, maxlength: 120 },
    jobDescription: { type: String, required: true },
    resumeText: { type: String, required: true },
    matchScore: { type: Number, required: true, min: 0, max: 100 },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    technicalQuestions: { type: [questionSchema], default: [] },
    behavioralQuestions: { type: [questionSchema], default: [] },
    preparationPlan: { type: [prepStepSchema], default: [] },
    // Which analyzer produced this report: the Gemini API or the local
    // keyword-matching fallback. Stored so the UI can label it honestly.
    engine: { type: String, enum: ['gemini', 'local'], required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InterviewReport', interviewReportSchema);
