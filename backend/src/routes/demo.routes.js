const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getDemos, createDemo, updateDemo, deleteDemo } = require('../controllers/controllers');

router.use(protect);
router.get('/', getDemos);
router.post('/', createDemo);
router.put('/:id', updateDemo);
router.delete('/:id', deleteDemo);

module.exports = router;
