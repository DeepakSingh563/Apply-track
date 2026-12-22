const analyticsService = require('../services/analytics.service');
const { asyncHandler } = require('../utils/asyncHandler');

const overview = asyncHandler(async (req, res) => {
  const data = await analyticsService.getOverview(req.userId);
  res.status(200).json({
    success: true,
    data,
  });
});

const status = asyncHandler(async (req, res) => {
  const items = await analyticsService.getStatusDistribution(req.userId);
  res.status(200).json({
    success: true,
    data: { items },
  });
});

const trends = asyncHandler(async (req, res) => {
  const items = await analyticsService.getApplicationTrends(req.userId, req.query.range);
  res.status(200).json({
    success: true,
    data: { items, range: req.query.range || '30d' },
  });
});

const sources = asyncHandler(async (req, res) => {
  const items = await analyticsService.getSourceDistribution(req.userId);
  res.status(200).json({
    success: true,
    data: { items },
  });
});

module.exports = { overview, status, trends, sources };
