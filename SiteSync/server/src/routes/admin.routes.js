const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { validateIdParam } = require('../middleware/validate.middleware');
const { uploadImage } = require('../middleware/upload.middleware');
const {
  pageCreateSchema,
  pageUpdateSchema,
  pageStatusSchema,
  postCreateSchema,
  postUpdateSchema,
  categorySchema,
  mediaUpdateSchema,
  menuCreateSchema,
  menuUpdateSchema,
  menuItemSchema,
  menuItemUpdateSchema,
  reorderMenuSchema,
  seoEntitySchema,
  settingsUpdateSchema,
  adminUserCreateSchema,
  adminUserUpdateSchema,
  adminUserStatusSchema,
  adminUserResetPasswordSchema,
} = require('../validators/cms.validators');

const dashboardController = require('../controllers/dashboard.controller');
const pageController = require('../controllers/page.controller');
const postController = require('../controllers/post.controller');
const categoryController = require('../controllers/category.controller');
const mediaController = require('../controllers/media.controller');
const navigationController = require('../controllers/navigation.controller');
const settingsController = require('../controllers/settings.controller');
const adminUserController = require('../controllers/adminUser.controller');

const router = express.Router();

router.use(requireAuth);

// Dashboard & notifications (all authenticated roles)
router.get('/dashboard', dashboardController.getOverview);
router.get('/notifications', dashboardController.getNotifications);
router.patch('/notifications/read-all', dashboardController.markNotificationsRead);
router.patch('/notifications/:id/read', validateIdParam('id'), dashboardController.markNotificationsRead);

// Pages (SUPER_ADMIN, ADMIN, EDITOR)
router.get('/pages', pageController.listPages);
router.get('/pages/:id', validateIdParam('id'), pageController.getPage);
router.post('/pages', validate(pageCreateSchema), pageController.createPage);
router.put('/pages/:id', validateIdParam('id'), validate(pageUpdateSchema), pageController.updatePage);
router.patch(
  '/pages/:id/status',
  validateIdParam('id'),
  validate(pageStatusSchema),
  pageController.togglePublishPage
);
router.delete('/pages/:id', validateIdParam('id'), pageController.deletePage);

// Posts (SUPER_ADMIN, ADMIN, EDITOR)
router.get('/posts', postController.listPosts);
router.get('/posts/:id', validateIdParam('id'), postController.getPost);
router.post('/posts', validate(postCreateSchema), postController.createPost);
router.put('/posts/:id', validateIdParam('id'), validate(postUpdateSchema), postController.updatePost);
router.delete('/posts/:id', validateIdParam('id'), postController.deletePost);

// Categories & Tags (SUPER_ADMIN, ADMIN, EDITOR)
router.get('/categories', categoryController.listCategories);
router.post('/categories', validate(categorySchema), categoryController.createCategory);
router.put('/categories/:id', validateIdParam('id'), validate(categorySchema), categoryController.updateCategory);
router.delete('/categories/:id', validateIdParam('id'), categoryController.deleteCategory);
router.get('/tags', categoryController.listTags);

// Media Library (SUPER_ADMIN, ADMIN, EDITOR)
router.get('/media', mediaController.listMedia);
router.post('/media', uploadImage.single('file'), mediaController.uploadMedia);
router.patch('/media/:id', validateIdParam('id'), validate(mediaUpdateSchema), mediaController.updateMedia);
router.delete('/media/:id', validateIdParam('id'), mediaController.deleteMedia);

// Navigation Menus (EDITOR can view; only SUPER_ADMIN & ADMIN can modify)
router.get('/menus', navigationController.listMenus);
router.post(
  '/menus',
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validate(menuCreateSchema),
  navigationController.createMenu
);
router.put(
  '/menus/:id',
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validateIdParam('id'),
  validate(menuUpdateSchema),
  navigationController.updateMenu
);
router.delete(
  '/menus/:id',
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validateIdParam('id'),
  navigationController.deleteMenu
);
router.post(
  '/menus/:id/items',
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validateIdParam('id'),
  validate(menuItemSchema),
  navigationController.addMenuItem
);
router.put(
  '/menus/:id/reorder',
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validateIdParam('id'),
  validate(reorderMenuSchema),
  navigationController.reorderMenuItems
);
router.put(
  '/menu-items/:itemId',
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validateIdParam('itemId'),
  validate(menuItemUpdateSchema),
  navigationController.updateMenuItem
);
router.delete(
  '/menu-items/:itemId',
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validateIdParam('itemId'),
  navigationController.deleteMenuItem
);

// SEO Management (all roles can view & edit entity SEO; global SEO is saved via PUT /settings)
router.get('/seo', settingsController.getSeoOverview);
router.put('/seo/entity', validate(seoEntitySchema), settingsController.updateEntitySeo);

// Settings (all roles can view; only SUPER_ADMIN & ADMIN can update)
router.get('/settings', settingsController.getSettings);
router.put(
  '/settings',
  requireRole('SUPER_ADMIN', 'ADMIN'),
  validate(settingsUpdateSchema),
  settingsController.updateSettings
);

// Admin Management (SUPER_ADMIN only)
router.get('/users', requireRole('SUPER_ADMIN'), adminUserController.listUsers);
router.get(
  '/users/:id',
  requireRole('SUPER_ADMIN'),
  validateIdParam('id'),
  adminUserController.getUser
);
router.post(
  '/users',
  requireRole('SUPER_ADMIN'),
  validate(adminUserCreateSchema),
  adminUserController.createUser
);
router.put(
  '/users/:id',
  requireRole('SUPER_ADMIN'),
  validateIdParam('id'),
  validate(adminUserUpdateSchema),
  adminUserController.updateUser
);
router.patch(
  '/users/:id/status',
  requireRole('SUPER_ADMIN'),
  validateIdParam('id'),
  validate(adminUserStatusSchema),
  adminUserController.updateUserStatus
);
router.post(
  '/users/:id/reset-password',
  requireRole('SUPER_ADMIN'),
  validateIdParam('id'),
  validate(adminUserResetPasswordSchema),
  adminUserController.resetPassword
);

module.exports = router;
