const dashboardService = require('../services/dashboard.service');
const { asyncHandler } = require('../utils/asyncHandler');

const stats = asyncHandler(async (req, res) => {
  const data = await dashboardService.getDashboardStats(req.userId);
  res.status(200).json({
    success: true,
    data,
  });
});

const recent = asyncHandler(async (req, res) => {
  const items = await dashboardService.getRecentApplications(req.userId, req.query.limit);
  res.status(200).json({
    success: true,
    data: { items },
  });
});

const upcoming = asyncHandler(async (req, res) => {
  const data = await dashboardService.getUpcomingActivities(req.userId, req.query.limit);
  res.status(200).json({
    success: true,
    data,
  });
});

module.exports = { stats, recent, upcoming };
