const reminderService = require('../services/reminder.service');
const { asyncHandler } = require('../utils/asyncHandler');

const create = asyncHandler(async (req, res) => {
  const reminder = await reminderService.createReminder(req.userId, req.body);
  res.status(201).json({
    success: true,
    message: 'Reminder created successfully',
    data: { reminder },
  });
});

const list = asyncHandler(async (req, res) => {
  const items = await reminderService.listReminders(req.userId, req.query);
  res.status(200).json({
    success: true,
    data: { items },
  });
});

const update = asyncHandler(async (req, res) => {
  const reminder = await reminderService.updateReminder(req.userId, req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Reminder updated successfully',
    data: { reminder },
  });
});

const complete = asyncHandler(async (req, res) => {
  const completed = req.body?.completed !== undefined ? req.body.completed : true;
  const reminder = await reminderService.completeReminder(req.userId, req.params.id, completed);
  res.status(200).json({
    success: true,
    message: completed ? 'Reminder marked as complete' : 'Reminder reopened',
    data: { reminder },
  });
});

const remove = asyncHandler(async (req, res) => {
  const result = await reminderService.deleteReminder(req.userId, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Reminder deleted successfully',
    data: result,
  });
});

module.exports = { create, list, update, complete, remove };
