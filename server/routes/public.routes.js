const express = require('express');
const controller = require('../controllers/public.controller');
const { messageLimiter } = require('../middlewares/rateLimit');

const router = express.Router();

router.get('/items', controller.listItems);
router.get('/items/:slug', controller.itemDetail);
router.get('/items/:slug/media', controller.itemMedia);
router.get('/items/:slug/timeline', controller.itemTimeline);
router.get('/items/:slug/craft', controller.itemCraft);
router.get('/items/:slug/inheritors', controller.itemInheritors);

router.get('/articles', controller.listArticles);
router.get('/articles/:slug', controller.articleDetail);

router.get('/messages', controller.listMessages);
router.post('/messages', messageLimiter, controller.createMessage);

module.exports = router;
