const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const JobApplication = require('../models/JobApplication');
const Activity = require('../models/Activity');
const Reminder = require('../models/Reminder');
const { env } = require('../config/env');
const { AppError } = require('../utils/AppError');

const SALT_ROUNDS = 12;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseDurationMs(duration) {
  const match = String(duration).match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2];
  const map = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return amount * map[unit];
}

function generateAccessToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
  });
}

async function issueRefreshToken(userId, clientType = 'web') {
  const rawToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + parseDurationMs(env.jwtRefreshExpiresIn));

  await RefreshToken.create({
    userId,
    tokenHash,
    clientType,
    expiresAt,
  });

  return { rawToken, tokenHash, expiresAt };
}

async function registerUser({ name, email, password, clientType = 'web' }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
  });

  const accessToken = generateAccessToken(user);
  const refresh = await issueRefreshToken(user._id, clientType);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken: refresh.rawToken,
    refreshExpiresAt: refresh.expiresAt,
  };
}

async function loginUser({ email, password, clientType = 'web' }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid email or password', 401);
  }

  const accessToken = generateAccessToken(user);
  const refresh = await issueRefreshToken(user._id, clientType);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken: refresh.rawToken,
    refreshExpiresAt: refresh.expiresAt,
  };
}

async function rotateRefreshToken(rawToken, clientType) {
  if (!rawToken || typeof rawToken !== 'string') {
    throw new AppError('Refresh token is required', 401);
  }

  const tokenHash = hashToken(rawToken);
  const stored = await RefreshToken.findOne({ tokenHash });

  if (!stored) {
    throw new AppError('Invalid refresh token', 401);
  }

  // Reuse detection: if a previously rotated/revoked token is used again, revoke all user sessions
  if (stored.revokedAt) {
    await RefreshToken.updateMany(
      { userId: stored.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    throw new AppError('Session compromised. Please log in again.', 401, {
      code: 'TOKEN_REUSED',
    });
  }

  if (stored.expiresAt <= new Date()) {
    stored.revokedAt = new Date();
    await stored.save();
    throw new AppError('Refresh token expired. Please log in again.', 401, {
      code: 'REFRESH_EXPIRED',
    });
  }

  const user = await User.findById(stored.userId);
  if (!user) {
    throw new AppError('User account no longer exists', 401);
  }

  const nextClientType = clientType || stored.clientType || 'web';
  const nextRefresh = await issueRefreshToken(user._id, nextClientType);

  stored.revokedAt = new Date();
  stored.replacedByHash = nextRefresh.tokenHash;
  await stored.save();

  const accessToken = generateAccessToken(user);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken: nextRefresh.rawToken,
    refreshExpiresAt: nextRefresh.expiresAt,
  };
}

async function revokeRefreshToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string') return;
  const tokenHash = hashToken(rawToken);
  await RefreshToken.updateOne(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

async function updateProfile(userId, updates) {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404);

  if (updates.email && updates.email !== user.email) {
    const exists = await User.findOne({ email: updates.email, _id: { $ne: userId } });
    if (exists) throw new AppError('Email is already in use', 409);
    user.email = updates.email;
  }

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.avatarUrl !== undefined) user.avatarUrl = updates.avatarUrl;
  if (updates.experienceLevel !== undefined) user.experienceLevel = updates.experienceLevel;

  if (updates.preferences) {
    if (updates.preferences.preferredRoles !== undefined) {
      user.preferences.preferredRoles = updates.preferences.preferredRoles;
    }
    if (updates.preferences.preferredLocations !== undefined) {
      user.preferences.preferredLocations = updates.preferences.preferredLocations;
    }
    if (updates.preferences.timezone !== undefined) {
      user.preferences.timezone = updates.preferences.timezone;
    }
    if (updates.preferences.notifications) {
      user.preferences.notifications = {
        ...user.preferences.notifications.toObject?.() || user.preferences.notifications,
        ...updates.preferences.notifications,
      };
    }
  }

  await user.save();
  return user.toJSON();
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError('User not found', 404);

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new AppError('Current password is incorrect', 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();

  // Revoke existing sessions so other devices re-authenticate
  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

async function deleteAccount(userId) {
  await Promise.all([
    Reminder.deleteMany({ userId }),
    Activity.deleteMany({ userId }),
    JobApplication.deleteMany({ userId }),
    RefreshToken.deleteMany({ userId }),
    User.deleteOne({ _id: userId }),
  ]);
}

module.exports = {
  registerUser,
  loginUser,
  rotateRefreshToken,
  revokeRefreshToken,
  updateProfile,
  changePassword,
  deleteAccount,
  parseDurationMs,
};
