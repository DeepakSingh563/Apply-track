const JobApplication = require('../models/JobApplication');
const { APPLICATION_STATUSES, JOB_TYPES, SOURCE_PLATFORMS } = require('../utils/constants');

async function getOverview(userId) {
  const [statusRows, jobTypeRows, totalCount] = await Promise.all([
    JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: { $ifNull: ['$jobType', 'unspecified'] }, count: { $sum: 1 } } },
    ]),
    JobApplication.countDocuments({ userId }),
  ]);

  const statusMap = Object.fromEntries(statusRows.map((r) => [r._id, r.count]));
  const totalSubmitted =
    (statusMap.applied || 0) +
    (statusMap.assessment || 0) +
    (statusMap.interview || 0) +
    (statusMap.offer || 0) +
    (statusMap.rejected || 0) +
    (statusMap.withdrawn || 0);

  const byJobType = JOB_TYPES.map((type) => {
    const match = jobTypeRows.find((r) => r._id === type);
    return { jobType: type, count: match ? match.count : 0 };
  }).filter((row) => row.count > 0);

  return {
    totalSaved: statusMap.saved || 0,
    totalApplications: totalCount,
    totalSubmitted,
    totalInterviews: statusMap.interview || 0,
    totalAssessments: statusMap.assessment || 0,
    totalOffers: statusMap.offer || 0,
    totalRejections: statusMap.rejected || 0,
    responseRate:
      totalSubmitted > 0
        ? Math.round(
            (((statusMap.assessment || 0) +
              (statusMap.interview || 0) +
              (statusMap.offer || 0) +
              (statusMap.rejected || 0)) /
              totalSubmitted) *
              100
          )
        : 0,
    byJobType,
  };
}

async function getStatusDistribution(userId) {
  const rows = await JobApplication.aggregate([
    { $match: { userId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = Object.fromEntries(rows.map((r) => [r._id, r.count]));
  return APPLICATION_STATUSES.map((status) => ({
    status,
    count: counts[status] || 0,
  }));
}

async function getApplicationTrends(userId, range = '30d') {
  const now = new Date();
  let days = 30;
  if (range === '7d') days = 7;
  if (range === '90d') days = 90;
  if (range === '180d') days = 180;

  const startDate = new Date(now);
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const format = days > 90 ? '%Y-%m' : '%Y-%m-%d';

  const rows = await JobApplication.aggregate([
    {
      $match: {
        userId,
        createdAt: { $gte: startDate },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format, date: '$createdAt' },
        },
        total: { $sum: 1 },
        submitted: {
          $sum: {
            $cond: [{ $ne: ['$status', 'saved'] }, 1, 0],
          },
        },
        interviews: {
          $sum: {
            $cond: [{ $eq: ['$status', 'interview'] }, 1, 0],
          },
        },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  if (days > 90) {
    return rows.map((row) => ({
      date: row._id,
      total: row.total,
      submitted: row.submitted,
      interviews: row.interviews,
    }));
  }

  const rowMap = new Map(rows.map((r) => [r._id, r]));
  const series = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const found = rowMap.get(key);
    series.push({
      date: key,
      total: found ? found.total : 0,
      submitted: found ? found.submitted : 0,
      interviews: found ? found.interviews : 0,
    });
  }

  return series;
}

async function getSourceDistribution(userId) {
  const rows = await JobApplication.aggregate([
    { $match: { userId } },
    {
      $group: {
        _id: {
          $cond: [
            { $or: [{ $eq: ['$sourcePlatform', null] }, { $eq: ['$sourcePlatform', ''] }] },
            'Other',
            '$sourcePlatform',
          ],
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
  ]);

  if (rows.length === 0) return [];

  const known = new Set(SOURCE_PLATFORMS);
  return rows.map((r) => ({
    source: known.has(r._id) ? r._id : 'Other',
    count: r.count,
  }));
}

module.exports = {
  getOverview,
  getStatusDistribution,
  getApplicationTrends,
  getSourceDistribution,
};
