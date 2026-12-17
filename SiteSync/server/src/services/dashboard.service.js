const prisma = require('../config/prisma');

async function getDashboardOverview() {
  const [
    totalPages,
    publishedPages,
    draftPages,
    totalPosts,
    publishedPosts,
    draftPosts,
    totalMedia,
    totalCategories,
    totalMenus,
    recentActivities,
    unreadNotifications,
    recentPages,
    recentPosts,
  ] = await Promise.all([
    prisma.page.count(),
    prisma.page.count({ where: { status: 'PUBLISHED' } }),
    prisma.page.count({ where: { status: 'DRAFT' } }),
    prisma.post.count(),
    prisma.post.count({ where: { status: 'PUBLISHED' } }),
    prisma.post.count({ where: { status: 'DRAFT' } }),
    prisma.media.count(),
    prisma.category.count(),
    prisma.navigationMenu.count(),
    prisma.activityLog.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.activityLog.count({ where: { isRead: false } }),
    prisma.page.findMany({
      take: 4,
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, slug: true, status: true, updatedAt: true },
    }),
    prisma.post.findMany({
      take: 4,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        updatedAt: true,
        category: { select: { name: true } },
      },
    }),
  ]);

  return {
    stats: {
      totalPages,
      publishedPages,
      draftPages,
      totalPosts,
      publishedPosts,
      draftPosts,
      totalPublished: publishedPages + publishedPosts,
      totalDrafts: draftPages + draftPosts,
      totalMedia,
      totalCategories,
      totalMenus,
      unreadNotifications,
    },
    recentActivities,
    recentPages,
    recentPosts,
  };
}

module.exports = { getDashboardOverview };
