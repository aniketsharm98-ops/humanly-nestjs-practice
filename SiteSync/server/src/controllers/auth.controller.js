const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.json({ success: true, data: result });
});

const logout = asyncHandler(async (_req, res) => {
  res.json({ success: true, message: 'Signed out successfully.' });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const updated = await authService.updateProfile(req.user.id, req.body);
  res.json({ success: true, data: updated });
});

module.exports = {
  login,
  logout,
  getMe,
  updateProfile,
};
