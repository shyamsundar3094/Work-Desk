const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { docUploader } = require('../config/cloudinary');
const { getDocs, createDoc, updateDoc, uploadDocFile, deleteDocFile } = require('../controllers/controllers');

router.use(protect);
router.get('/', getDocs);
router.post('/', createDoc);
router.put('/:id', updateDoc);
router.post('/:id/upload', docUploader.single('file'), uploadDocFile);
router.delete('/:id/files/:fileId', deleteDocFile);

module.exports = router;
