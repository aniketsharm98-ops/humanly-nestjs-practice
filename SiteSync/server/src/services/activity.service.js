const prisma = require('../config/prisma');

async function logActivity({ userId = null, action, entityType, entityId = null, description }) {
  try {
    return await prisma.activityLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        description,
      },
    });
  } catch (err) {
    // Non-blocking audit log failure should not crash primary operation
    console.error('[ActivityLog Error]', err.message);
    return null;
  }
}

async function listRecentActivities(limit = 15) {
  return prisma.activityLog.findMany({
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}

async function markNotificationsRead(id = null) {
  if (id) {
    return prisma.activityLog.update({
      where: { id },
      data: { isRead: true },
    });
  }
  return prisma.activityLog.updateMany({
    where: { isRead: false },
    data: { isRead: true },
  });
}

module.exports = {
  logActivity,
  listRecentActivities,
  markNotificationsRead,
};
