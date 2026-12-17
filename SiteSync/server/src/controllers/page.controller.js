const asyncHandler = require('../utils/asyncHandler');
const pageService = require('../services/page.service');

const listPages = asyncHandler(async (req, res) => {
  const pages = await pageService.listPages({
    status: req.query.status,
    search: req.query.search,
  });
  res.json({ success: true, data: pages });
});

const getPage = asyncHandler(async (req, res) => {
  const page = await pageService.getPageById(Number(req.params.id));
  res.json({ success: true, data: page });
});

const createPage = asyncHandler(async (req, res) => {
  const page = await pageService.createPage(req.body, req.user.id);
  res.status(201).json({ success: true, data: page });
});

const updatePage = asyncHandler(async (req, res) => {
  const page = await pageService.updatePage(Number(req.params.id), req.body, req.user.id);
  res.json({ success: true, data: page });
});

const togglePublishPage = asyncHandler(async (req, res) => {
  const status = req.body.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
  const page = await pageService.setPageStatus(Number(req.params.id), status, req.user.id);
  res.json({ success: true, data: page });
});

const deletePage = asyncHandler(async (req, res) => {
  await pageService.deletePage(Number(req.params.id), req.user.id);
  res.json({ success: true, message: 'Page deleted.' });
});

module.exports = {
  listPages,
  getPage,
  createPage,
  updatePage,
  togglePublishPage,
  deletePage,
};
