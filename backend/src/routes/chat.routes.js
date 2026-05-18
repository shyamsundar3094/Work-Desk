const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/authMiddleware');
const { chatUploader } = require('../config/cloudinary');
const { getChatMessages, sendChatMessage, pinMessage, getPinnedMessages } = require('../controllers/controllers');

router.use(protect);
router.get('/:projectId/messages', getChatMessages);
router.post('/:projectId/messages', chatUploader.single('file'), sendChatMessage);
router.post('/messages/:messageId/pin', pinMessage);
router.get('/:projectId/pinned', getPinnedMessages);

module.exports = router;
