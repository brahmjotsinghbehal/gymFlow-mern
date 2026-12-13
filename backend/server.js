const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

dotenv.config();

const { connectDB } = require('./config/db');
const { seedDatabase } = require('./config/seed');

const app = express();

// Core Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
const routes = {
  '/api/auth': require('./routes/auth.routes'),
  '/api/dashboard': require('./routes/dashboard.routes'),
  '/api/members': require('./routes/member.routes'),
  '/api/attendance': require('./routes/attendance.routes'),
  '/api/plans': require('./routes/plan.routes'),
  '/api/payments': require('./routes/payment.routes'),
  '/api/trainers': require('./routes/trainer.routes'),
  '/api/classes': require('./routes/class.routes'),
  '/api/reports': require('./routes/report.routes'),
  '/api/settings': require('./routes/settings.routes'),
};

Object.entries(routes).forEach(([mountPath, router]) => app.use(mountPath, router));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    product: 'GymFlow SaaS',
    timestamp: new Date().toISOString(),
  });
});

// Serve uploaded static assets (Multer destination)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Serve built React frontend (dist) or fallback to frontend/
const distPath = path.join(__dirname, '../frontend/dist');
const frontendPath = fs.existsSync(distPath) ? distPath : path.join(__dirname, '../frontend');
app.use(express.static(frontendPath));

// SPA catch-all fallback
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ success: false, message: 'API endpoint not found.' });
  }
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error occurred.',
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    await seedDatabase();

    return app.listen(PORT, () => {
      console.log(`\n======================================================`);
      console.log(`GymFlow running at: http://localhost:${PORT}`);
      console.log(`Demo Login: vikram@ironhouse.in | Password: admin123`);
      console.log(`======================================================\n`);
    });
  } catch (err) {
    console.error('Fatal startup error:', err);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
