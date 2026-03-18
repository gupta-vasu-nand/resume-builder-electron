const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const logger = require('./logger');

// Configure storage
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        let uploadPath = path.join(__dirname, '../../uploads');

        // Determine subfolder based on upload type
        if (req.baseUrl.includes('profile')) {
            uploadPath = path.join(uploadPath, 'profiles');
        } else if (req.baseUrl.includes('project')) {
            uploadPath = path.join(uploadPath, 'projects');
        } else if (req.baseUrl.includes('certificate')) {
            uploadPath = path.join(uploadPath, 'certifications');
        } else if (req.baseUrl.includes('publication')) {
            uploadPath = path.join(uploadPath, 'publications');
        } else if (req.baseUrl.includes('portfolio')) {
            uploadPath = path.join(uploadPath, 'portfolio');
        }

        // Ensure directory exists
        await fs.ensureDir(uploadPath);
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        // Generate unique filename
        const uniqueId = uuidv4();
        const ext = path.extname(file.originalname);
        const sanitizedName = file.originalname
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .substring(0, 50);
        const filename = `${Date.now()}-${uniqueId}${ext}`;
        cb(null, filename);
    }
});

// File filter
const fileFilter = (req, file, cb) => {
    const allowedTypes = process.env.ALLOWED_IMAGE_TYPES.split(',');

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG and WebP images are allowed.'), false);
    }
};

// Create multer instance
const upload = multer({
    storage: storage,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 // 5MB default
    },
    fileFilter: fileFilter
});

// Error handling middleware
upload.handleError = (error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: `File too large. Maximum size is ${process.env.MAX_FILE_SIZE / 1048576}MB`
            });
        }
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
    next(error);
};

module.exports = upload;