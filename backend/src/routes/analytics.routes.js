const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/overview', analyticsController.overview);
router.get('/status', analyticsController.status);
router.get('/trends', analyticsController.trends);
router.get('/sources', analyticsController.sources);

module.exports = router;
