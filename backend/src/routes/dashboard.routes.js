const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/stats', dashboardController.stats);
router.get('/recent', dashboardController.recent);
router.get('/upcoming', dashboardController.upcoming);

module.exports = router;
