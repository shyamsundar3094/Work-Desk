const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/authMiddleware');
const { getTasks, createTask, updateTask, deleteTask, getTaskComments, addTaskComment } = require('../controllers/controllers');

router.use(protect);
router.get('/', getTasks);
router.post('/', createTask);
router.put('/:taskId', updateTask);
router.delete('/:taskId', deleteTask);
router.get('/:taskId/comments', getTaskComments);
router.post('/:taskId/comments', addTaskComment);

module.exports = router;
