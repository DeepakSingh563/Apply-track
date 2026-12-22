const mongoose = require('mongoose');
const JobApplication = require('../models/JobApplication');
const Activity = require('../models/Activity');
const Reminder = require('../models/Reminder');
const { AppError } = require('../utils/AppError');
const { normalizeJobUrl, escapeRegex } = require('../utils/url');

const STATUS_LABELS = {
  saved: 'Saved',
  applied: 'Applied',
  assessment: 'Assessment',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};

async function syncLinkedReminders(userId, application) {
  const tasks = [
    {
      sourceField: 'deadline',
      type: 'deadline',
      date: application.deadline,
      title: `Application deadline: ${application.company} — ${application.jobTitle}`,
    },
    {
      sourceField: 'followUpDate',
      type: 'follow-up',
      date: application.followUpDate,
      title: `Follow up: ${application.company} — ${application.jobTitle}`,
    },
  ];

  for (const item of tasks) {
    const existing = await Reminder.findOne({
      userId,
      applicationId: application._id,
      sourceField: item.sourceField,
    });

    if (item.date) {
      if (existing) {
        const dueChanged = !existing.dueAt || existing.dueAt.getTime() !== item.date.getTime();
        existing.title = item.title;
        existing.dueAt = item.date;
        if (dueChanged && item.date > new Date()) {
          existing.completed = false;
          existing.completedAt = null;
          existing.notifiedAt = null;
        }
        await existing.save();
      } else {
        await Reminder.create({
          userId,
          applicationId: application._id,
          title: item.title,
          type: item.type,
          sourceField: item.sourceField,
          dueAt: item.date,
        });
      }
    } else if (existing && !existing.completed) {
      await Reminder.deleteOne({ _id: existing._id });
    }
  }
}

async function findDuplicateByUrl(userId, rawUrl, excludeId = null) {
  const normalizedJobUrl = normalizeJobUrl(rawUrl);
  if (!normalizedJobUrl) return null;

  const query = { userId, normalizedJobUrl };
  if (excludeId && mongoose.isValidObjectId(excludeId)) {
    query._id = { $ne: excludeId };
  }

  return JobApplication.findOne(query).select(
    '_id company jobTitle status jobUrl sourcePlatform createdAt updatedAt'
  );
}

async function createApplication(userId, payload) {
  const { allowDuplicate, ...data } = payload;
  const normalizedJobUrl = normalizeJobUrl(data.jobUrl);

  if (normalizedJobUrl && !allowDuplicate) {
    const duplicate = await JobApplication.findOne({ userId, normalizedJobUrl }).select(
      '_id company jobTitle status jobUrl sourcePlatform createdAt updatedAt'
    );
    if (duplicate) {
      throw new AppError('An application with this job URL already exists', 409, {
        code: 'DUPLICATE_APPLICATION',
        data: { existingApplication: duplicate },
      });
    }
  }

  const appliedAt =
    data.appliedAt !== undefined
      ? data.appliedAt
      : data.status === 'applied'
      ? new Date()
      : null;

  const application = await JobApplication.create({
    ...data,
    userId,
    normalizedJobUrl,
    appliedAt,
  });

  await Activity.create({
    userId,
    applicationId: application._id,
    action: 'created',
    previousStatus: null,
    newStatus: application.status,
    description: `Added ${application.jobTitle} at ${application.company} (${STATUS_LABELS[application.status]})`,
  });

  await syncLinkedReminders(userId, application);

  return application;
}

async function listApplications(userId, query) {
  const {
    page,
    limit,
    search,
    status,
    jobType,
    sourcePlatform,
    location,
    appliedFrom,
    appliedTo,
    upcomingDeadline,
    sortBy,
    order,
  } = query;

  const filter = { userId };

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: safeRegex }, { jobTitle: safeRegex }];
  }

  if (status) {
    const statuses = status
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    filter.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
  }

  if (jobType) {
    filter.jobType = jobType;
  }

  if (sourcePlatform) {
    filter.sourcePlatform = sourcePlatform;
  }

  if (location) {
    filter.location = new RegExp(escapeRegex(location), 'i');
  }

  if (appliedFrom || appliedTo) {
    filter.appliedAt = {};
    if (appliedFrom) {
      const fromDate = new Date(appliedFrom);
      if (!Number.isNaN(fromDate.getTime())) filter.appliedAt.$gte = fromDate;
    }
    if (appliedTo) {
      const toDate = new Date(appliedTo);
      if (!Number.isNaN(toDate.getTime())) {
        toDate.setUTCHours(23, 59, 59, 999);
        filter.appliedAt.$lte = toDate;
      }
    }
    if (Object.keys(filter.appliedAt).length === 0) delete filter.appliedAt;
  }

  if (upcomingDeadline === 'true') {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    filter.deadline = { $gte: startOfToday };
  }

  const sortDirection = order === 'asc' ? 1 : -1;
  const sort = { [sortBy]: sortDirection, _id: -1 };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    JobApplication.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    JobApplication.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  };
}

async function getApplicationById(userId, applicationId) {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw new AppError('Invalid application ID', 400);
  }

  const application = await JobApplication.findOne({ _id: applicationId, userId });
  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const [activities, reminders] = await Promise.all([
    Activity.find({ userId, applicationId: application._id }).sort({ createdAt: -1 }).lean(),
    Reminder.find({ userId, applicationId: application._id }).sort({ dueAt: 1 }).lean(),
  ]);

  return {
    application: application.toJSON(),
    activities,
    reminders,
  };
}

async function updateApplication(userId, applicationId, updates) {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw new AppError('Invalid application ID', 400);
  }

  const application = await JobApplication.findOne({ _id: applicationId, userId });
  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const previousStatus = application.status;
  const changedFields = [];

  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) continue;
    if (key === 'jobUrl') {
      application.jobUrl = value;
      application.normalizedJobUrl = normalizeJobUrl(value);
      changedFields.push(key);
    } else {
      application[key] = value;
      changedFields.push(key);
    }
  }

  if (
    updates.status &&
    updates.status !== previousStatus &&
    ['applied', 'assessment', 'interview', 'offer'].includes(updates.status) &&
    !application.appliedAt
  ) {
    application.appliedAt = new Date();
  }

  await application.save();

  if (updates.status && updates.status !== previousStatus) {
    await Activity.create({
      userId,
      applicationId: application._id,
      action: 'status_changed',
      previousStatus,
      newStatus: application.status,
      description: `Status changed from ${STATUS_LABELS[previousStatus]} to ${STATUS_LABELS[application.status]}`,
    });
  } else if (changedFields.length > 0) {
    await Activity.create({
      userId,
      applicationId: application._id,
      action: 'updated',
      previousStatus: application.status,
      newStatus: application.status,
      description: `Updated application details (${changedFields.slice(0, 4).join(', ')})`,
    });
  }

  if (updates.deadline !== undefined || updates.followUpDate !== undefined || updates.company || updates.jobTitle) {
    await syncLinkedReminders(userId, application);
  }

  return application.toJSON();
}

async function updateApplicationStatus(userId, applicationId, { status, note }) {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw new AppError('Invalid application ID', 400);
  }

  const application = await JobApplication.findOne({ _id: applicationId, userId });
  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const previousStatus = application.status;
  application.status = status;

  if (['applied', 'assessment', 'interview', 'offer'].includes(status) && !application.appliedAt) {
    application.appliedAt = new Date();
  }

  await application.save();

  if (previousStatus !== status || note) {
    const desc =
      previousStatus !== status
        ? `Status changed from ${STATUS_LABELS[previousStatus]} to ${STATUS_LABELS[status]}${note ? ` — ${note}` : ''}`
        : `Note added: ${note}`;

    await Activity.create({
      userId,
      applicationId: application._id,
      action: 'status_changed',
      previousStatus,
      newStatus: status,
      description: desc,
    });
  }

  return application.toJSON();
}

async function deleteApplication(userId, applicationId) {
  if (!mongoose.isValidObjectId(applicationId)) {
    throw new AppError('Invalid application ID', 400);
  }

  const application = await JobApplication.findOneAndDelete({ _id: applicationId, userId });
  if (!application) {
    throw new AppError('Application not found', 404);
  }

  await Promise.all([
    Activity.deleteMany({ userId, applicationId: application._id }),
    Reminder.deleteMany({ userId, applicationId: application._id }),
  ]);

  return { deletedId: application._id };
}

module.exports = {
  createApplication,
  listApplications,
  getApplicationById,
  updateApplication,
  updateApplicationStatus,
  deleteApplication,
  findDuplicateByUrl,
};
