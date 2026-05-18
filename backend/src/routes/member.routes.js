const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { profileUploader } = require('../config/cloudinary');
const { getMembers, getMemberById, createMember, updateMember, deactivateMember } = require('../controllers/member.controller');

router.use(protect);
router.get('/', getMembers);
router.get('/:id', getMemberById);
router.post('/', adminOnly, createMember);
router.put('/:id', adminOnly, profileUploader.single('profilePhoto'), updateMember);
router.delete('/:id', adminOnly, deactivateMember);

module.exports = router;
