const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { getProjects, getProjectById, createProject, updateProject, addProjectMember, removeProjectMember } = require('../controllers/controllers');

router.use(protect);
router.get('/', getProjects);
router.get('/:id', getProjectById);
router.post('/', adminOnly, createProject);
router.put('/:id', adminOnly, updateProject);
router.post('/:id/members', adminOnly, addProjectMember);
router.delete('/:id/members/:memberId', adminOnly, removeProjectMember);

module.exports = router;
