const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { getReports } = require('../controllers/controllers');

router.use(protect);
router.get('/', getReports);

module.exports = router;
