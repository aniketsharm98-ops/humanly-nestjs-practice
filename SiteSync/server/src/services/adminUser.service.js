const prisma = require('../config/prisma');
const { hashPassword } = require('../utils/password');
const ApiError = require('../utils/ApiError');
const { logActivity } = require('./activity.service');

const ADMIN_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  passwordUpdatedAt: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
};

function assertSuperAdmin(actorUser) {
  if (!actorUser || actorUser.role !== 'SUPER_ADMIN') {
    throw new ApiError(403, 'Only a Super Admin can manage admin accounts.');
  }
}

async function listAdminUsers({ search, role, status } = {}) {
  const where = {};
  if (role && ['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(role)) {
    where.role = role;
  }
  if (status === 'active') {
    where.isActive = true;
  } else if (status === 'inactive') {
    where.isActive = false;
  }
  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [users, total, active, inactive, superAdmins, admins, editors] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ isActive: 'desc' }, { createdAt: 'asc' }],
      select: ADMIN_USER_SELECT,
    }),
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: false } }),
    prisma.user.count({ where: { role: 'SUPER_ADMIN', isActive: true } }),
    prisma.user.count({ where: { role: 'ADMIN', isActive: true } }),
    prisma.user.count({ where: { role: 'EDITOR', isActive: true } }),
  ]);

  return {
    users,
    summary: {
      total,
      active,
      inactive,
      superAdmins,
      admins,
      editors,
    },
  };
}

async function getAdminUserById(id) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: ADMIN_USER_SELECT,
  });
  if (!user) {
    throw new ApiError(404, 'Admin account not found.');
  }
  return user;
}

async function createAdminUser(data, actorUser) {
  assertSuperAdmin(actorUser);

  const normalizedEmail = data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existing) {
    throw new ApiError(409, 'An admin account with that email address already exists.');
  }

  const passwordHash = await hashPassword(data.password);
  const now = new Date();

  const created = await prisma.user.create({
    data: {
      name: data.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: data.role,
      isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      passwordUpdatedAt: now,
    },
    select: ADMIN_USER_SELECT,
  });

  await logActivity({
    userId: actorUser.id,
    action: 'CREATE',
    entityType: 'USER',
    entityId: created.id,
    description: `${actorUser.name} created ${created.role} account for ${created.email}`,
  });

  return created;
}

async function updateAdminUser(id, data, actorUser) {
  assertSuperAdmin(actorUser);

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Admin account not found.');
  }

  if (data.email !== undefined) {
    const normalizedEmail = data.email.trim().toLowerCase();
    if (normalizedEmail !== existing.email) {
      const collision = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (collision) {
        throw new ApiError(409, 'An admin account with that email address already exists.');
      }
    }
  }

  const nextRole = data.role !== undefined ? data.role : existing.role;
  const nextIsActive = data.isActive !== undefined ? Boolean(data.isActive) : existing.isActive;

  if (id === actorUser.id && nextIsActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own active account while signed in.');
  }

  // Prevent demoting or deactivating the last active Super Admin
  const losingSuperAdminPrivilege =
    existing.role === 'SUPER_ADMIN' &&
    existing.isActive &&
    (nextRole !== 'SUPER_ADMIN' || nextIsActive === false);

  if (losingSuperAdminPrivilege) {
    const remainingActiveSuperAdmins = await prisma.user.count({
      where: {
        role: 'SUPER_ADMIN',
        isActive: true,
        id: { not: id },
      },
    });
    if (remainingActiveSuperAdmins === 0) {
      throw new ApiError(
        400,
        'Cannot demote or deactivate the last active Super Admin account.'
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      name: data.name !== undefined ? data.name.trim() : existing.name,
      email: data.email !== undefined ? data.email.trim().toLowerCase() : existing.email,
      role: nextRole,
      isActive: nextIsActive,
    },
    select: ADMIN_USER_SELECT,
  });

  let action = 'UPDATE';
  let description = `${actorUser.name} updated admin account ${updated.email} (${updated.role})`;
  if (existing.isActive !== updated.isActive) {
    action = updated.isActive ? 'REACTIVATE' : 'DEACTIVATE';
    description = `${actorUser.name} ${updated.isActive ? 'reactivated' : 'deactivated'} account ${updated.email}`;
  }

  await logActivity({
    userId: actorUser.id,
    action,
    entityType: 'USER',
    entityId: updated.id,
    description,
  });

  return updated;
}

async function setAdminStatus(id, isActive, actorUser) {
  return updateAdminUser(id, { isActive }, actorUser);
}

async function resetAdminPassword(id, newPassword, actorUser) {
  assertSuperAdmin(actorUser);

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Admin account not found.');
  }

  const passwordHash = await hashPassword(newPassword);
  const updated = await prisma.user.update({
    where: { id },
    data: {
      passwordHash,
      passwordUpdatedAt: new Date(),
    },
    select: ADMIN_USER_SELECT,
  });

  await logActivity({
    userId: actorUser.id,
    action: 'PASSWORD_RESET',
    entityType: 'USER',
    entityId: updated.id,
    description: `${actorUser.name} reset the password for ${updated.email}`,
  });

  return updated;
}

module.exports = {
  listAdminUsers,
  getAdminUserById,
  createAdminUser,
  updateAdminUser,
  setAdminStatus,
  resetAdminPassword,
};
