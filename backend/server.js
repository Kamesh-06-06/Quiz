const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { ensureSchema } = require('./config/ensureSchema');

const authRoutes = require('./routes/auth');
const examAuthRoutes = require('./routes/examAuth');
const examRoutes = require('./routes/exams');
const examAttemptRoutes = require('./routes/examAttempts');
const roomRoutes = require('./routes/rooms');
const questionRoutes = require('./routes/questions');
const resultRoutes = require('./routes/results');
const qualificationRoutes = require('./routes/qualifications');
const antiCheatRoutes = require('./routes/antiCheat');
const quizRoutes = require('./routes/quiz');
const adminRoutes = require('./routes/admin');
const leaderboardRoutes = require('./routes/leaderboard');

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = [
  'https://quiz-6lrm.vercel.app',
  'https://quiz-kamesh15.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000'
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Handle preflight requests explicitly
app.options('*', cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Ensure database tables/columns are initialized once per cold start
app.use('/api', async (req, res, next) => {
  if (process.env.SKIP_SCHEMA_SYNC === '1') return next();
  try {
    await ensureSchema();
    return next();
  } catch (err) {
    console.error('Schema sync error:', err.message);
    return res.status(500).json({ message: 'Database connection or schema initialization failed.' });
  }
});

app.use('/api/students', authRoutes);
app.use('/api/auth', examAuthRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/exam-sessions', examAttemptRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/qualifications', qualificationRoutes);
app.use('/api/anti-cheat', antiCheatRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// Global error fallback
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error.' });
});

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;