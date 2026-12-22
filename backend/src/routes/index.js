const express = require('express');
const authRoutes = require('./auth.routes');
const applicationRoutes = require('./application.routes');
const dashboardRoutes = require('./dashboard.routes');
const reminderRoutes = require('./reminder.routes');
const analyticsRoutes = require('./analytics.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'ApplyTrack API is running',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/applications', applicationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reminders', reminderRoutes);
router.use('/analytics', analyticsRoutes);

module.exports = router;
