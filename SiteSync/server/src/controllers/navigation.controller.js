const asyncHandler = require('../utils/asyncHandler');
const navigationService = require('../services/navigation.service');

const listMenus = asyncHandler(async (_req, res) => {
  const menus = await navigationService.listMenus();
  res.json({ success: true, data: menus });
});

const createMenu = asyncHandler(async (req, res) => {
  const menu = await navigationService.createMenu(req.body, req.user.id);
  res.status(201).json({ success: true, data: menu });
});

const updateMenu = asyncHandler(async (req, res) => {
  const menu = await navigationService.updateMenu(Number(req.params.id), req.body, req.user.id);
  res.json({ success: true, data: menu });
});

const deleteMenu = asyncHandler(async (req, res) => {
  await navigationService.deleteMenu(Number(req.params.id), req.user.id);
  res.json({ success: true, message: 'Navigation menu deleted.' });
});

const addMenuItem = asyncHandler(async (req, res) => {
  const item = await navigationService.addMenuItem(Number(req.params.id), req.body, req.user.id);
  res.status(201).json({ success: true, data: item });
});

const updateMenuItem = asyncHandler(async (req, res) => {
  const item = await navigationService.updateMenuItem(
    Number(req.params.itemId),
    req.body,
    req.user.id
  );
  res.json({ success: true, data: item });
});

const deleteMenuItem = asyncHandler(async (req, res) => {
  await navigationService.deleteMenuItem(Number(req.params.itemId), req.user.id);
  res.json({ success: true, message: 'Navigation item removed.' });
});

const reorderMenuItems = asyncHandler(async (req, res) => {
  const menu = await navigationService.reorderMenuItems(
    Number(req.params.id),
    req.body.orderedIds,
    req.user.id
  );
  res.json({ success: true, data: menu });
});

module.exports = {
  listMenus,
  createMenu,
  updateMenu,
  deleteMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  reorderMenuItems,
};
