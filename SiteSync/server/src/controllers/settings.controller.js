const asyncHandler = require('../utils/asyncHandler');
const settingsService = require('../services/settings.service');

const getSettings = asyncHandler(async (_req, res) => {
  const settings = await settingsService.getSettings();
  res.json({ success: true, data: settings });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.updateSettings(req.body, req.user.id);
  res.json({ success: true, data: settings });
});

const getSeoOverview = asyncHandler(async (_req, res) => {
  const overview = await settingsService.getSeoOverview();
  res.json({ success: true, data: overview });
});

const updateEntitySeo = asyncHandler(async (req, res) => {
  const updated = await settingsService.updateEntitySeo(req.body, req.user.id);
  res.json({ success: true, data: updated });
});

module.exports = {
  getSettings,
  updateSettings,
  getSeoOverview,
  updateEntitySeo,
};
