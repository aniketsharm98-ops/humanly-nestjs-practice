const prisma = require('../config/prisma');
const { verifyPassword, hashPassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('./activity.service');

async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'This admin account has been deactivated. Contact a Super Admin.'
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      passwordUpdatedAt: true,
      avatarUrl: true,
      createdAt: true,
    },
  });

  const token = signToken({
    sub: updated.id,
    email: updated.email,
    role: updated.role,
  });

  await logActivity({
    userId: updated.id,
    action: 'LOGIN',
    entityType: 'AUTH',
    entityId: updated.id,
    description: `${updated.name} (${updated.role}) signed in to the Admin Panel`,
  });

  return {
    token,
    user: updated,
  };
}

async function updateProfile(userId, { name, avatarUrl, currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const updateData = {};
  if (name !== undefined) updateData.name = name.trim();
  if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl || null;

  if (newPassword) {
    if (!currentPassword) {
      throw new ApiError(400, 'Current password is required to set a new password.');
    }
    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      throw new ApiError(400, 'Current password is incorrect.');
    }
    updateData.passwordHash = await hashPassword(newPassword);
    updateData.passwordUpdatedAt = new Date();
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      passwordUpdatedAt: true,
      avatarUrl: true,
      createdAt: true,
    },
  });

  await logActivity({
    userId,
    action: 'UPDATE',
    entityType: 'AUTH',
    entityId: userId,
    description: `Updated admin profile for ${updated.name}`,
  });

  return updated;
}

module.exports = {
  login,
  updateProfile,
};
