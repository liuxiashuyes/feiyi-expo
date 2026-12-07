const express = require('express');
const authController = require('../controllers/auth.controller');
const publicRoutes = require('./public.routes');
const adminRoutes = require('./admin.routes');
const { verifyToken } = require('../middlewares/auth');
const { loginLimiter } = require('../middlewares/rateLimit');

const router = express.Router();

router.post('/auth/login', loginLimiter, authController.login);
router.get('/auth/me', verifyToken, authController.me);
router.post('/auth/logout', verifyToken, authController.logout);

router.use('/public', publicRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
