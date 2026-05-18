const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Allowed file types
const ALLOWED_FORMATS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg', 'gif', 'mp4', 'mov'];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

const createStorage = (folder) => new CloudinaryStorage({
  cloudinary,
  params: {
    folder: `workdesk/${folder}`,
    allowed_formats: ALLOWED_FORMATS,
    resource_type: 'auto',
  },
});

const docUploader = multer({
  storage: createStorage('documents'),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    const ext = file.originalname.split('.').pop().toLowerCase();
    if (ALLOWED_FORMATS.includes(ext)) cb(null, true);
    else cb(new Error(`File type .${ext} is not allowed`));
  },
});

const chatUploader = multer({
  storage: createStorage('chat'),
  limits: { fileSize: MAX_FILE_SIZE },
});

const profileUploader = multer({
  storage: createStorage('profiles'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed for profile photos'));
  },
});

const deleteFile = async (publicId) => {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'auto' });
  } catch (err) {
    console.error('[Cloudinary] Delete error:', err.message);
  }
};

module.exports = { cloudinary, docUploader, chatUploader, profileUploader, deleteFile };
