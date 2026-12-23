const multer = require('multer');

// 404 for unknown API routes.
function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Central error handler: every route forwards errors here with next(err),
// so error responses always have the same { message } shape.
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Resume PDF must be 3 MB or smaller'
      : `Upload error: ${err.message}`;
    return res.status(400).json({ message });
  }
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(', ');
    return res.status(400).json({ message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }
  const status = err.statusCode || 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({ message: err.message || 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
