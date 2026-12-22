const { z } = require('zod');
const { REMINDER_TYPES } = require('../utils/constants');

const dateSchema = z
  .union([z.string().trim(), z.date()])
  .transform((val) => (val instanceof Date ? val : new Date(val)))
  .refine((val) => !Number.isNaN(val.getTime()), {
    message: 'Please provide a valid due date',
  });

const createReminderSchema = z.object({
  applicationId: z.string().trim().nullable().optional(),
  title: z.string().trim().min(1, 'Title is required').max(200),
  type: z.enum(REMINDER_TYPES).optional().default('custom'),
  dueAt: dateSchema,
  notes: z.string().trim().max(1000).optional().default(''),
});

const updateReminderSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  type: z.enum(REMINDER_TYPES).optional(),
  dueAt: dateSchema.optional(),
  completed: z.boolean().optional(),
  notes: z.string().trim().max(1000).optional(),
});

const listRemindersQuerySchema = z.object({
  status: z.enum(['all', 'pending', 'completed', 'overdue', 'upcoming']).optional().default('all'),
  type: z.enum([...REMINDER_TYPES, '']).optional().default(''),
  applicationId: z.string().trim().optional().default(''),
});

module.exports = {
  createReminderSchema,
  updateReminderSchema,
  listRemindersQuerySchema,
};
