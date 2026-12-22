const express = require('express');
const reminderController = require('../controllers/reminder.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createReminderSchema,
  updateReminderSchema,
  listRemindersQuerySchema,
} = require('../validators/reminder.validator');

const router = express.Router();

router.use(protect);

router.post('/', validate(createReminderSchema), reminderController.create);
router.get('/', validate(listRemindersQuerySchema, 'query'), reminderController.list);
router.patch('/:id', validate(updateReminderSchema), reminderController.update);
router.patch('/:id/complete', reminderController.complete);
router.delete('/:id', reminderController.remove);

module.exports = router;
