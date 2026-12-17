const asyncHandler = require('../utils/asyncHandler');
const adminUserService = require('../services/adminUser.service');

const listUsers = asyncHandler(async (req, res) => {
  const data = await adminUserService.listAdminUsers({
    search: req.query.search,
    role: req.query.role,
    status: req.query.status,
  });
  res.json({ success: true, data });
});

const getUser = asyncHandler(async (req, res) => {
  const user = await adminUserService.getAdminUserById(Number(req.params.id));
  res.json({ success: true, data: user });
});

const createUser = asyncHandler(async (req, res) => {
  const created = await adminUserService.createAdminUser(req.body, req.user);
  res.status(201).json({ success: true, data: created });
});

const updateUser = asyncHandler(async (req, res) => {
  const updated = await adminUserService.updateAdminUser(
    Number(req.params.id),
    req.body,
    req.user
  );
  res.json({ success: true, data: updated });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const updated = await adminUserService.setAdminStatus(
    Number(req.params.id),
    req.body.isActive,
    req.user
  );
  res.json({ success: true, data: updated });
});

const resetPassword = asyncHandler(async (req, res) => {
  const updated = await adminUserService.resetAdminPassword(
    Number(req.params.id),
    req.body.newPassword,
    req.user
  );
  res.json({ success: true, data: updated, message: 'Password reset successfully.' });
});

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  updateUserStatus,
  resetPassword,
};
