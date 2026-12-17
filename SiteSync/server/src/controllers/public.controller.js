const asyncHandler = require('../utils/asyncHandler');
const settingsService = require('../services/settings.service');
const navigationService = require('../services/navigation.service');
const pageService = require('../services/page.service');
const postService = require('../services/post.service');
const categoryService = require('../services/category.service');
const prisma = require('../config/prisma');

const getSiteBootstrap = asyncHandler(async (_req, res) => {
  const [settings, menus, pages, latestPosts, categories] = await Promise.all([
    settingsService.getSettings(),
    navigationService.listMenus(),
    pageService.listPages({ status: 'PUBLISHED' }),
    postService.listPosts({ status: 'PUBLISHED', limit: 3 }),
    categoryService.listCategories(),
  ]);

  const headerMenu = menus.find((m) => m.location === 'header') || menus[0] || { items: [] };
  const footerMenu = menus.find((m) => m.location === 'footer') || { items: [] };
  const homePage = pages.find((p) => p.isHome) || null;

  res.json({
    success: true,
    data: {
      settings,
      headerMenu,
      footerMenu,
      homePage,
      publishedPages: pages.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        isHome: p.isHome,
      })),
      latestPosts,
      categories,
    },
  });
});

const getPublishedPage = asyncHandler(async (req, res) => {
  const page = await pageService.getPublishedPageBySlug(req.params.slug);
  res.json({ success: true, data: page });
});

const listPublishedPosts = asyncHandler(async (req, res) => {
  const [posts, categories, tags] = await Promise.all([
    postService.listPosts({
      status: 'PUBLISHED',
      categorySlug: req.query.category,
      tagSlug: req.query.tag,
      search: req.query.search,
    }),
    categoryService.listCategories(),
    prisma.tag.findMany({ orderBy: { name: 'asc' } }),
  ]);

  res.json({
    success: true,
    data: {
      posts,
      categories,
      tags,
    },
  });
});

const getPublishedPost = asyncHandler(async (req, res) => {
  const post = await postService.getPublishedPostBySlug(req.params.slug);
  res.json({ success: true, data: post });
});

module.exports = {
  getSiteBootstrap,
  getPublishedPage,
  listPublishedPosts,
  getPublishedPost,
};
