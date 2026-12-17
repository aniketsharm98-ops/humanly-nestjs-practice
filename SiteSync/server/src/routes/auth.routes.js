const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { loginSchema, profileUpdateSchema } = require('../validators/cms.validators');

const router = express.Router();

router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.getMe);
router.put('/profile', requireAuth, validate(profileUpdateSchema), authController.updateProfile);

module.exports = router;
