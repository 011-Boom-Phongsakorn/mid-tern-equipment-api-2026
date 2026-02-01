const express = require('express');
const router = express.Router();
const { upload, uploadImage, deleteImage } = require('../controllers/uploadController');
const { protect, admin } = require('../middleware/auth');

// Admin only for delete, all authenticated users can upload
router.post('/', protect, upload.single('image'), uploadImage);
router.delete('/', protect, admin, deleteImage);

module.exports = router;
