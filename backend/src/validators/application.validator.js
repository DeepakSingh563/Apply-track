const { z } = require('zod');
const { APPLICATION_STATUSES, JOB_TYPES, SOURCE_PLATFORMS } = require('../utils/constants');

const optionalDateSchema = z
  .union([z.string().trim(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const d = val instanceof Date ? val : new Date(val);
    return d;
  })
  .refine((val) => val === undefined || val === null || !Number.isNaN(val.getTime()), {
    message: 'Invalid date value',
  });

const optionalUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((val) => val === '' || /^https?:\/\//i.test(val), {
    message: 'Job URL must start with http:// or https://',
  })
  .optional()
  .default('');

const createApplicationSchema = z.object({
  company: z.string().trim().min(1, 'Company name is required').max(150),
  jobTitle: z.string().trim().min(1, 'Job title is required').max(200),
  jobUrl: optionalUrlSchema,
  description: z.string().trim().max(20000).optional().default(''),
  location: z.string().trim().max(200).optional().default(''),
  jobType: z.enum([...JOB_TYPES, '']).optional().default('full-time'),
  salary: z.string().trim().max(120).optional().default(''),
  sourcePlatform: z.enum([...SOURCE_PLATFORMS, '']).optional().default('Other'),
  status: z.enum(APPLICATION_STATUSES).default('saved'),
  deadline: optionalDateSchema,
  appliedAt: optionalDateSchema,
  followUpDate: optionalDateSchema,
  notes: z.string().trim().max(10000).optional().default(''),
  allowDuplicate: z.boolean().optional().default(false),
});

const updateApplicationSchema = z.object({
  company: z.string().trim().min(1, 'Company name cannot be empty').max(150).optional(),
  jobTitle: z.string().trim().min(1, 'Job title cannot be empty').max(200).optional(),
  jobUrl: z
    .string()
    .trim()
    .max(2000)
    .refine((val) => val === '' || /^https?:\/\//i.test(val), {
      message: 'Job URL must start with http:// or https://',
    })
    .optional(),
  description: z.string().trim().max(20000).optional(),
  location: z.string().trim().max(200).optional(),
  jobType: z.enum([...JOB_TYPES, '']).optional(),
  salary: z.string().trim().max(120).optional(),
  sourcePlatform: z.enum([...SOURCE_PLATFORMS, '']).optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  deadline: optionalDateSchema,
  appliedAt: optionalDateSchema,
  followUpDate: optionalDateSchema,
  notes: z.string().trim().max(10000).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES, {
    errorMap: () => ({ message: 'Invalid application status' }),
  }),
  note: z.string().trim().max(500).optional(),
});

const listApplicationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(200).optional().default(''),
  status: z.string().trim().optional().default(''),
  jobType: z.string().trim().optional().default(''),
  sourcePlatform: z.string().trim().optional().default(''),
  location: z.string().trim().max(200).optional().default(''),
  appliedFrom: z.string().trim().optional().default(''),
  appliedTo: z.string().trim().optional().default(''),
  upcomingDeadline: z.enum(['true', 'false', '']).optional().default(''),
  sortBy: z
    .enum(['createdAt', 'updatedAt', 'deadline', 'company', 'appliedAt'])
    .optional()
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).optional().default('desc'),
});

const checkDuplicateQuerySchema = z.object({
  url: z.string().trim().min(1, 'URL query parameter is required').max(2000),
});

module.exports = {
  createApplicationSchema,
  updateApplicationSchema,
  updateStatusSchema,
  listApplicationsQuerySchema,
  checkDuplicateQuerySchema,
};
