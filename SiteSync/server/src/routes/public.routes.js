const express = require('express');
const publicController = require('../controllers/public.controller');

const router = express.Router();

router.get('/bootstrap', publicController.getSiteBootstrap);
router.get('/pages/:slug', publicController.getPublishedPage);
router.get('/posts', publicController.listPublishedPosts);
router.get('/posts/:slug', publicController.getPublishedPost);

module.exports = router;
