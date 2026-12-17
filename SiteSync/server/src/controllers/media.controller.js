const asyncHandler = require('../utils/asyncHandler');
const mediaService = require('../services/media.service');

const listMedia = asyncHandler(async (_req, res) => {
  const items = await mediaService.listMedia();
  res.json({ success: true, data: items });
});

const uploadMedia = asyncHandler(async (req, res) => {
  const item = await mediaService.createMedia(req.file, req.body.altText, req.user.id);
  res.status(201).json({ success: true, data: item });
});

const updateMedia = asyncHandler(async (req, res) => {
  const item = await mediaService.updateMedia(Number(req.params.id), req.body.altText, req.user.id);
  res.json({ success: true, data: item });
});

const deleteMedia = asyncHandler(async (req, res) => {
  await mediaService.deleteMedia(Number(req.params.id), req.user.id);
  res.json({ success: true, message: 'Media file deleted.' });
});

module.exports = {
  listMedia,
  uploadMedia,
  updateMedia,
  deleteMedia,
};
