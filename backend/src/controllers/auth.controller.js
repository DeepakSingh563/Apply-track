const authService = require('../services/auth.service');
const { env } = require('../config/env');
const { asyncHandler } = require('../utils/asyncHandler');

const REFRESH_COOKIE_NAME = 'refreshToken';

function getCookieOptions(expiresAt) {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
    expires: expiresAt,
  };
}

function resolveClientType(req) {
  const headerType = req.headers['x-client-type'];
  if (headerType === 'extension' || req.body?.clientType === 'extension') {
    return 'extension';
  }
  return 'web';
}

const register = asyncHandler(async (req, res) => {
  const clientType = resolveClientType(req);
  const { user, accessToken, refreshToken, refreshExpiresAt } = await authService.registerUser({
    ...req.body,
    clientType,
  });

  if (clientType === 'web') {
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getCookieOptions(refreshExpiresAt));
  }

  const data = {
    user,
    accessToken,
    ...(clientType === 'extension' ? { refreshToken, refreshExpiresAt } : {}),
  };

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data,
  });
});

const login = asyncHandler(async (req, res) => {
  const clientType = resolveClientType(req);
  const { user, accessToken, refreshToken, refreshExpiresAt } = await authService.loginUser({
    ...req.body,
    clientType,
  });

  if (clientType === 'web') {
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getCookieOptions(refreshExpiresAt));
  }

  const data = {
    user,
    accessToken,
    ...(clientType === 'extension' ? { refreshToken, refreshExpiresAt } : {}),
  };

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const clientType = resolveClientType(req);
  const incomingToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];

  const { user, accessToken, refreshToken, refreshExpiresAt } =
    await authService.rotateRefreshToken(incomingToken, clientType);

  if (clientType === 'web' && !req.body?.refreshToken) {
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getCookieOptions(refreshExpiresAt));
  }

  const data = {
    user,
    accessToken,
    ...(clientType === 'extension' || req.body?.refreshToken
      ? { refreshToken, refreshExpiresAt }
      : {}),
  };

  res.status(200).json({
    success: true,
    message: 'Token refreshed',
    data,
  });
});

const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.revokeRefreshToken(incomingToken);

  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user.toJSON() },
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.userId, req.body);
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.userId, req.body);
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
  });
  res.status(200).json({
    success: true,
    message: 'Password updated. Please log in again.',
  });
});

const deleteMe = asyncHandler(async (req, res) => {
  await authService.deleteAccount(req.userId);
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
  });
  res.status(200).json({
    success: true,
    message: 'Account and all associated data deleted',
  });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
  updateMe,
  changePassword,
  deleteMe,
};
