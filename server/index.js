require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const reportRoutes = require('./routes/reports');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Allow the React client (Vite dev server by default) to call this API.
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Interview AI server running on http://localhost:${PORT}`);
    console.log(process.env.GEMINI_API_KEY
      ? `Analysis engine: Google Gemini (${process.env.GEMINI_MODEL || 'gemini-2.0-flash'}) with local fallback`
      : 'Analysis engine: local fallback (set GEMINI_API_KEY in server/.env to enable Gemini)');
  });
});
