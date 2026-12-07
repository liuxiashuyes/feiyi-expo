const express = require('express');
const controller = require('../controllers/admin.controller');
const { verifyToken, requireRole } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');

const router = express.Router();

router.use(verifyToken);

router.get('/items', controller.listItems);
router.post('/items', controller.createItem);
router.put('/items/:id', controller.updateItem);
router.delete('/items/:id', controller.removeItem);

router.get('/items/:itemId/media', controller.listMedia);
router.post('/items/:itemId/media', controller.createMedia);
router.put('/media/:id', controller.updateMedia);
router.delete('/media/:id', controller.removeMedia);

router.get('/items/:itemId/timeline', controller.listTimeline);
router.post('/items/:itemId/timeline', controller.createTimeline);
router.put('/timeline/:id', controller.updateTimeline);
router.delete('/timeline/:id', controller.removeTimeline);

router.get('/items/:itemId/craft', controller.listCraft);
router.post('/items/:itemId/craft', controller.createCraft);
router.put('/craft/:id', controller.updateCraft);
router.delete('/craft/:id', controller.removeCraft);

router.get('/items/:itemId/inheritors', controller.listInheritors);
router.post('/items/:itemId/inheritors', controller.createInheritor);
router.put('/inheritors/:id', controller.updateInheritor);
router.delete('/inheritors/:id', controller.removeInheritor);

router.get('/articles', controller.listArticles);
router.post('/articles', controller.createArticle);
router.put('/articles/:id', controller.updateArticle);
router.delete('/articles/:id', controller.removeArticle);

router.get('/messages', controller.listMessages);
router.patch('/messages/:id', requireRole('admin', 'editor'), controller.auditMessage);
router.delete('/messages/:id', requireRole('admin'), controller.removeMessage);

router.get('/users', requireRole('admin'), controller.listUsers);
router.post('/users', requireRole('admin'), controller.createUser);

router.get('/stats/overview', controller.overview);
router.get('/stats/trend', controller.trend);

router.post('/upload', upload.single('file'), controller.uploadFile);

module.exports = router;
