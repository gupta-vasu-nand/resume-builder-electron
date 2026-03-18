const fs = require('fs-extra');
const path = require('path');
const crypto = require('crypto');
const mime = require('mime-types');
const logger = require('../config/logger');

class FileHelper {
    constructor() {
        this.uploadBaseDir = path.join(__dirname, '../../uploads');
        this.exportBaseDir = path.join(__dirname, '../../exports');
    }

    async ensureDirectory(dir) {
        await fs.ensureDir(dir);
    }

    generateFileName(originalName, prefix = '') {
        const timestamp = Date.now();
        const random = crypto.randomBytes(8).toString('hex');
        const ext = path.extname(originalName);
        const base = path.basename(originalName, ext)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .substring(0, 50);

        return `${prefix}${base}-${timestamp}-${random}${ext}`;
    }

    async saveFile(file, directory, options = {}) {
        const {
            prefix = '',
            maxSize = 5 * 1024 * 1024, // 5MB default
            allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
        } = options;

        // Check file size
        if (file.size > maxSize) {
            throw new Error(`File too large. Maximum size is ${maxSize / 1024 / 1024}MB`);
        }

        // Check file type
        if (!allowedTypes.includes(file.mimetype)) {
            throw new Error(`File type not allowed. Allowed types: ${allowedTypes.join(', ')}`);
        }

        // Ensure directory exists
        const targetDir = path.join(this.uploadBaseDir, directory);
        await this.ensureDirectory(targetDir);

        // Generate filename
        const filename = this.generateFileName(file.originalname, prefix);
        const filepath = path.join(targetDir, filename);

        // Save file
        await fs.move(file.path, filepath, { overwrite: true });

        // Get file info
        const stats = await fs.stat(filepath);

        return {
            filename,
            originalname: file.originalname,
            path: `/uploads/${directory}/${filename}`,
            size: stats.size,
            mimetype: file.mimetype,
            created: stats.birthtime
        };
    }

    async deleteFile(filepath) {
        const fullPath = path.join(__dirname, '../..', filepath);

        // Security: Ensure file is within uploads or exports directory
        const normalizedPath = path.normalize(fullPath);
        if (!normalizedPath.startsWith(this.uploadBaseDir) &&
            !normalizedPath.startsWith(this.exportBaseDir)) {
            throw new Error('Invalid file path');
        }

        if (await fs.pathExists(normalizedPath)) {
            await fs.remove(normalizedPath);
            logger.info('File deleted', { path: filepath });
            return true;
        }

        return false;
    }

    async getFileInfo(filepath) {
        const fullPath = path.join(__dirname, '../..', filepath);

        if (!await fs.pathExists(fullPath)) {
            return null;
        }

        const stats = await fs.stat(fullPath);
        const mimeType = mime.lookup(fullPath) || 'application/octet-stream';

        return {
            path: filepath,
            size: stats.size,
            created: stats.birthtime,
            modified: stats.mtime,
            mimeType,
            isImage: mimeType.startsWith('image/')
        };
    }

    async cleanupOldFiles(directory, maxAge = 7 * 24 * 60 * 60 * 1000) { // 7 days default
        const dir = path.join(this.uploadBaseDir, directory);

        if (!await fs.pathExists(dir)) {
            return { deleted: 0 };
        }

        const files = await fs.readdir(dir);
        const now = Date.now();
        let deleted = 0;

        for (const file of files) {
            const filepath = path.join(dir, file);
            const stats = await fs.stat(filepath);

            if (now - stats.mtime.getTime() > maxAge) {
                await fs.remove(filepath);
                deleted++;
                logger.info('Cleaned up old file', { file, directory });
            }
        }

        return { deleted };
    }

    async getDirectorySize(directory) {
        const dir = path.join(this.uploadBaseDir, directory);

        if (!await fs.pathExists(dir)) {
            return 0;
        }

        let totalSize = 0;
        const files = await fs.readdir(dir);

        for (const file of files) {
            const filepath = path.join(dir, file);
            const stats = await fs.stat(filepath);
            totalSize += stats.size;
        }

        return totalSize;
    }

    formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';

        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }
}

module.exports = new FileHelper();