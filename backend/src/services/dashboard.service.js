const JobApplication = require('../models/JobApplication');
const Reminder = require('../models/Reminder');

async function getDashboardStats(userId) {
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [statusCounts, upcomingDeadlines, pendingFollowUps, totalRecords] = await Promise.all([
    JobApplication.aggregate([
      { $match: { userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    JobApplication.countDocuments({
      userId,
      deadline: { $gte: startOfToday, $lte: nextWeek },
      status: { $nin: ['rejected', 'withdrawn', 'offer'] },
    }),
    Reminder.countDocuments({
      userId,
      completed: false,
      type: 'follow-up',
      dueAt: { $lte: nextWeek },
    }),
    JobApplication.countDocuments({ userId }),
  ]);

  const byStatus = statusCounts.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  const saved = byStatus.saved || 0;
  const applied = byStatus.applied || 0;
  const assessment = byStatus.assessment || 0;
  const interview = byStatus.interview || 0;
  const offer = byStatus.offer || 0;
  const rejected = byStatus.rejected || 0;
  const withdrawn = byStatus.withdrawn || 0;

  return {
    totalRecords,
    savedOpportunities: saved,
    totalSubmitted: applied + assessment + interview + offer + rejected + withdrawn,
    inProgress: applied + assessment + interview,
    interviewsScheduled: interview,
    offersReceived: offer,
    rejectedApplications: rejected,
    upcomingDeadlines,
    pendingFollowUps,
    byStatus: {
      saved,
      applied,
      assessment,
      interview,
      offer,
      rejected,
      withdrawn,
    },
  };
}

async function getRecentApplications(userId, limit = 5) {
  return JobApplication.find({ userId })
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 5, 20))
    .select('company jobTitle status appliedAt followUpDate deadline sourcePlatform jobType createdAt updatedAt')
    .lean();
}

async function getUpcomingActivities(userId, limit = 8) {
  const now = new Date();
  const safeLimit = Math.min(Number(limit) || 8, 25);

  const [reminders, interviewApps] = await Promise.all([
    Reminder.find({
      userId,
      completed: false,
    })
      .populate('applicationId', 'company jobTitle status')
      .sort({ dueAt: 1 })
      .limit(safeLimit)
      .lean(),
    JobApplication.find({
      userId,
      status: 'interview',
    })
      .sort({ updatedAt: -1 })
      .limit(5)
      .select('company jobTitle status followUpDate deadline updatedAt')
      .lean(),
  ]);

  const upcomingDeadlines = reminders.filter((r) => r.type === 'deadline');
  const followUps = reminders.filter((r) => r.type === 'follow-up');
  const interviews = reminders.filter((r) => r.type === 'interview');
  const overdue = reminders.filter((r) => new Date(r.dueAt) < now);

  return {
    reminders,
    upcomingDeadlines,
    followUps,
    interviews,
    interviewApplications: interviewApps,
    overdueCount: overdue.length,
  };
}

module.exports = {
  getDashboardStats,
  getRecentApplications,
  getUpcomingActivities,
};
