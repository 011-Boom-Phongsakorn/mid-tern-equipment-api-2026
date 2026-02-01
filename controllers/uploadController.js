const multer = require('multer');
const supabase = require('../config/supabase');

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Not an image! Please upload only images.'), false);
        }
    }
});

// @desc    Upload image to Supabase
// @route   POST /api/upload
const uploadImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        const file = req.file;
        const fileName = `${Date.now()}-${file.originalname.replace(/\s/g, '-')}`;
        const filePath = `equipment-images/${fileName}`;

        // Upload to Supabase Storage
        const { data, error } = await supabase.storage
            .from('equipment-images')
            .upload(filePath, file.buffer, {
                contentType: file.mimetype,
                cacheControl: '3600'
            });

        if (error) {
            console.error('Supabase upload error:', error);
            return res.status(500).json({ message: 'Upload failed', error: error.message });
        }

        // Get public URL
        const { data: publicUrl } = supabase.storage
            .from('equipment-images')
            .getPublicUrl(filePath);

        res.json({
            message: 'Upload successful',
            url: publicUrl.publicUrl,
            path: filePath
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// @desc    Delete image from Supabase
// @route   DELETE /api/upload
const deleteImage = async (req, res) => {
    try {
        const { path } = req.body;

        if (!path) {
            return res.status(400).json({ message: 'File path is required' });
        }

        const { error } = await supabase.storage
            .from('equipment-images')
            .remove([path]);

        if (error) {
            console.error('Supabase delete error:', error);
            return res.status(500).json({ message: 'Delete failed', error: error.message });
        }

        res.json({ message: 'File deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    upload,
    uploadImage,
    deleteImage
};
