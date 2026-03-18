const fs = require('fs-extra');
const path = require('path');
const sharp = require('sharp');
const logger = require('../config/logger');
const { HTTP_STATUS, UPLOAD } = require('../config/constants');

// Process and optimize image
const processImage = async (inputPath, outputPath, options = {}) => {
    try {
        let image = sharp(inputPath);

        // Get metadata
        const metadata = await image.metadata();

        // Resize if too large
        if (metadata.width > 1200 || metadata.height > 1200) {
            image = image.resize(1200, 1200, {
                fit: 'inside',
                withoutEnlargement: true
            });
        }

        // Convert to WebP for better compression
        if (options.format === 'webp' || metadata.format !== 'webp') {
            image = image.webp({ quality: 80 });
        }

        await image.toFile(outputPath);

        // Remove original file
        await fs.remove(inputPath);

        return {
            success: true,
            path: outputPath,
            size: (await fs.stat(outputPath)).size
        };
    } catch (error) {
        logger.error('Image processing error:', error);
        throw error;
    }
};

// Handle profile image upload
exports.uploadProfile = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const processedPath = req.file.path.replace(path.extname(req.file.path), '.webp');

        const result = await processImage(req.file.path, processedPath, {
            format: 'webp'
        });

        const fileUrl = `/uploads/profiles/${path.basename(processedPath)}`;

        logger.info('Profile image uploaded', {
            filename: path.basename(processedPath),
            size: result.size
        });

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: {
                url: fileUrl,
                filename: path.basename(processedPath),
                size: result.size
            },
            message: 'Profile image uploaded successfully'
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Handle project image upload
exports.uploadProject = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const processedPath = req.file.path.replace(path.extname(req.file.path), '.webp');

        const result = await processImage(req.file.path, processedPath, {
            format: 'webp'
        });

        const fileUrl = `/uploads/projects/${path.basename(processedPath)}`;

        logger.info('Project image uploaded', {
            filename: path.basename(processedPath),
            size: result.size
        });

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: {
                url: fileUrl,
                filename: path.basename(processedPath),
                size: result.size
            }
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Handle certificate upload
exports.uploadCertificate = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const processedPath = req.file.path.replace(path.extname(req.file.path), '.webp');

        const result = await processImage(req.file.path, processedPath, {
            format: 'webp'
        });

        const fileUrl = `/uploads/certifications/${path.basename(processedPath)}`;

        logger.info('Certificate uploaded', {
            filename: path.basename(processedPath),
            size: result.size
        });

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: {
                url: fileUrl,
                filename: path.basename(processedPath),
                size: result.size
            }
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Handle publication upload
exports.uploadPublication = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const processedPath = req.file.path.replace(path.extname(req.file.path), '.webp');

        const result = await processImage(req.file.path, processedPath, {
            format: 'webp'
        });

        const fileUrl = `/uploads/publications/${path.basename(processedPath)}`;

        logger.info('Publication image uploaded', {
            filename: path.basename(processedPath),
            size: result.size
        });

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: {
                url: fileUrl,
                filename: path.basename(processedPath),
                size: result.size
            }
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Handle portfolio upload
exports.uploadPortfolio = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const processedPath = req.file.path.replace(path.extname(req.file.path), '.webp');

        const result = await processImage(req.file.path, processedPath, {
            format: 'webp'
        });

        const fileUrl = `/uploads/portfolio/${path.basename(processedPath)}`;

        logger.info('Portfolio image uploaded', {
            filename: path.basename(processedPath),
            size: result.size
        });

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: {
                url: fileUrl,
                filename: path.basename(processedPath),
                size: result.size
            }
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Delete uploaded file
exports.deleteFile = async (req, res, next) => {
    try {
        const { filepath } = req.body;

        if (!filepath) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'File path is required'
            });
        }

        // Security: Ensure file is within uploads directory
        const fullPath = path.join(__dirname, '../../', filepath);
        const uploadsDir = path.join(__dirname, '../../uploads');

        if (!fullPath.startsWith(uploadsDir)) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'Invalid file path'
            });
        }

        // Check if file exists
        if (await fs.pathExists(fullPath)) {
            await fs.remove(fullPath);
            logger.info('File deleted', { filepath });
        }

        res.status(HTTP_STATUS.OK).json({
            success: true,
            message: 'File deleted successfully'
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};