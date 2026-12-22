const mongoose = require('mongoose');
const Reminder = require('../models/Reminder');
const JobApplication = require('../models/JobApplication');
const Activity = require('../models/Activity');
const { AppError } = require('../utils/AppError');

async function createReminder(userId, data) {
  let app = null;
  if (data.applicationId) {
    if (!mongoose.isValidObjectId(data.applicationId)) {
      throw new AppError('Invalid application ID', 400);
    }
    app = await JobApplication.findOne({ _id: data.applicationId, userId });
    if (!app) {
      throw new AppError('Linked application not found', 404);
    }
  }

  const reminder = await Reminder.create({
    userId,
    applicationId: app ? app._id : null,
    title: data.title,
    type: data.type || 'custom',
    sourceField: 'manual',
    dueAt: data.dueAt,
    notes: data.notes || '',
  });

  if (app) {
    await Activity.create({
      userId,
      applicationId: app._id,
      action: 'reminder_added',
      previousStatus: app.status,
      newStatus: app.status,
      description: `Reminder scheduled: ${reminder.title}`,
    });
  }

  return reminder.populate('applicationId', 'company jobTitle status');
}

async function listReminders(userId, { status, type, applicationId }) {
  const filter = { userId };
  const now = new Date();

  if (status === 'pending') filter.completed = false;
  if (status === 'completed') filter.completed = true;
  if (status === 'overdue') {
    filter.completed = false;
    filter.dueAt = { $lt: now };
  }
  if (status === 'upcoming') {
    filter.completed = false;
    filter.dueAt = { $gte: now };
  }
  if (type) filter.type = type;
  if (applicationId) {
    if (!mongoose.isValidObjectId(applicationId)) {
      throw new AppError('Invalid application ID', 400);
    }
    filter.applicationId = applicationId;
  }

  return Reminder.find(filter)
    .populate('applicationId', 'company jobTitle status')
    .sort({ completed: 1, dueAt: 1 })
    .lean();
}

async function updateReminder(userId, reminderId, updates) {
  if (!mongoose.isValidObjectId(reminderId)) {
    throw new AppError('Invalid reminder ID', 400);
  }

  const reminder = await Reminder.findOne({ _id: reminderId, userId });
  if (!reminder) {
    throw new AppError('Reminder not found', 404);
  }

  if (updates.title !== undefined) reminder.title = updates.title;
  if (updates.type !== undefined) reminder.type = updates.type;
  if (updates.notes !== undefined) reminder.notes = updates.notes;
  if (updates.dueAt !== undefined) {
    reminder.dueAt = updates.dueAt;
    reminder.notifiedAt = null;
  }
  if (updates.completed !== undefined) {
    reminder.completed = updates.completed;
    reminder.completedAt = updates.completed ? new Date() : null;
  }

  await reminder.save();
  return reminder.populate('applicationId', 'company jobTitle status');
}

async function completeReminder(userId, reminderId, completed = true) {
  if (!mongoose.isValidObjectId(reminderId)) {
    throw new AppError('Invalid reminder ID', 400);
  }

  const reminder = await Reminder.findOne({ _id: reminderId, userId });
  if (!reminder) {
    throw new AppError('Reminder not found', 404);
  }

  reminder.completed = Boolean(completed);
  reminder.completedAt = reminder.completed ? new Date() : null;
  await reminder.save();

  if (reminder.completed && reminder.applicationId) {
    await Activity.create({
      userId,
      applicationId: reminder.applicationId,
      action: 'reminder_completed',
      description: `Completed reminder: ${reminder.title}`,
    });
  }

  return reminder.populate('applicationId', 'company jobTitle status');
}

async function deleteReminder(userId, reminderId) {
  if (!mongoose.isValidObjectId(reminderId)) {
    throw new AppError('Invalid reminder ID', 400);
  }

  const reminder = await Reminder.findOneAndDelete({ _id: reminderId, userId });
  if (!reminder) {
    throw new AppError('Reminder not found', 404);
  }

  return { deletedId: reminder._id };
}

module.exports = {
  createReminder,
  listReminders,
  updateReminder,
  completeReminder,
  deleteReminder,
};
