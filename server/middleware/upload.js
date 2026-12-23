const multer = require('multer');

const MAX_RESUME_BYTES = 3 * 1024 * 1024; // 3 MB

// Keep the PDF in memory (req.file.buffer) — we only need its text,
// so there is no reason to write files to disk.
const uploadResume = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_BYTES, files: 1 },
  fileFilter(req, file, cb) {
    const isPdf = file.mimetype === 'application/pdf'
      || file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      const error = new Error('Resume upload must be a PDF file');
      error.statusCode = 400;
      return cb(error);
    }
    return cb(null, true);
  },
});

module.exports = { uploadResume, MAX_RESUME_BYTES };
