const asyncHandler = require('../utils/asyncHandler');
const categoryService = require('../services/category.service');

const listCategories = asyncHandler(async (_req, res) => {
  const categories = await categoryService.listCategories();
  res.json({ success: true, data: categories });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body, req.user.id);
  res.status(201).json({ success: true, data: category });
});

const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(
    Number(req.params.id),
    req.body,
    req.user.id
  );
  res.json({ success: true, data: category });
});

const deleteCategory = asyncHandler(async (req, res) => {
  await categoryService.deleteCategory(Number(req.params.id), req.user.id);
  res.json({ success: true, message: 'Category deleted.' });
});

const listTags = asyncHandler(async (_req, res) => {
  const tags = await categoryService.listTags();
  res.json({ success: true, data: tags });
});

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listTags,
};
