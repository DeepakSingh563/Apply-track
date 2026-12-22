const { z } = require('zod');
const { EXPERIENCE_LEVELS } = require('../utils/constants');

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
    email: z.string().trim().toLowerCase().email('Please provide a valid email address').max(254),
    password: passwordSchema,
    confirmPassword: z.string(),
    clientType: z.enum(['web', 'extension']).optional().default('web'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
  clientType: z.enum(['web', 'extension']).optional().default('web'),
});

const refreshSchema = z.object({
  refreshToken: z.string().optional(),
  clientType: z.enum(['web', 'extension']).optional(),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address').max(254).optional(),
  avatarUrl: z
    .string()
    .trim()
    .max(1000)
    .refine((v) => v === '' || /^https?:\/\//i.test(v), 'Avatar URL must start with http:// or https://')
    .optional(),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).optional(),
  preferences: z
    .object({
      preferredRoles: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
      preferredLocations: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
      timezone: z.string().trim().min(1).max(100).optional(),
      notifications: z
        .object({
          inAppReminders: z.boolean().optional(),
          browserNotifications: z.boolean().optional(),
          deadlineReminders: z.boolean().optional(),
          followUpReminders: z.boolean().optional(),
        })
        .optional(),
    })
    .optional(),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'New passwords do not match',
    path: ['confirmNewPassword'],
  });

module.exports = {
  registerSchema,
  loginSchema,
  refreshSchema,
  updateProfileSchema,
  changePasswordSchema,
};
