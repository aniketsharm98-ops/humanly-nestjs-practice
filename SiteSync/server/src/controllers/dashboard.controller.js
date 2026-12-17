const asyncHandler = require('../utils/asyncHandler');
const dashboardService = require('../services/dashboard.service');
const activityService = require('../services/activity.service');

const getOverview = asyncHandler(async (_req, res) => {
  const overview = await dashboardService.getDashboardOverview();
  res.json({ success: true, data: overview });
});

const getNotifications = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) || 12;
  const items = await activityService.listRecentActivities(limit);
  res.json({ success: true, data: items });
});

const markNotificationsRead = asyncHandler(async (req, res) => {
  const id = req.params.id ? Number(req.params.id) : null;
  await activityService.markNotificationsRead(id);
  res.json({ success: true, message: 'Notifications marked as read.' });
});

module.exports = {
  getOverview,
  getNotifications,
  markNotificationsRead,
};
