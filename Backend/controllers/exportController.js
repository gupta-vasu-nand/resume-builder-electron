const fs = require('fs-extra');
const path = require('path');
const PDFDocument = require('pdfkit');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = require('docx');
const Resume = require('../models/Resume');
const pdfService = require('../services/pdfService');
const docxService = require('../services/docxService');
const logger = require('../config/logger');
const { HTTP_STATUS, EXPORT_FORMATS } = require('../config/constants');

// Export to PDF
exports.exportToPDF = async (req, res, next) => {
    const startTime = Date.now();

    try {
        const { id } = req.params;
        const { template = 'modern' } = req.query;

        // Get resume data
        const resume = await Resume.findById(id);
        if (!resume) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Resume not found'
            });
        }

        // Generate PDF
        const pdfBuffer = await pdfService.generatePDF(resume, template);

        // Save PDF
        const filename = `${resume.resumeName.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.pdf`;
        const filepath = path.join(__dirname, '../../exports/pdf', filename);
        await fs.writeFile(filepath, pdfBuffer);

        const duration = Date.now() - startTime;
        logger.info('PDF exported', {
            id,
            filename,
            duration,
            size: pdfBuffer.length
        });

        // Send file
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(pdfBuffer);

    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Export to DOCX
exports.exportToDOCX = async (req, res, next) => {
    const startTime = Date.now();

    try {
        const { id } = req.params;

        // Get resume data
        const resume = await Resume.findById(id);
        if (!resume) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Resume not found'
            });
        }

        // Generate DOCX
        const docBuffer = await docxService.generateDOCX(resume);

        // Save DOCX
        const filename = `${resume.resumeName.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.docx`;
        const filepath = path.join(__dirname, '../../exports/docx', filename);
        await fs.writeFile(filepath, docBuffer);

        const duration = Date.now() - startTime;
        logger.info('DOCX exported', {
            id,
            filename,
            duration,
            size: docBuffer.length
        });

        // Send file
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(docBuffer);

    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Preview resume in browser
exports.previewResume = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { template = 'modern' } = req.query;

        const resume = await Resume.findById(id);
        if (!resume) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Resume not found'
            });
        }

        // Generate HTML preview using template service
        const html = await templateService.renderTemplate(
            template,
            resume.toObject(),
            resume.documentType || 'resume'
        );

        // Send HTML with proper content type
        res.setHeader('Content-Type', 'text/html');
        res.send(html);

    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Get list of exported files
exports.getExports = async (req, res, next) => {
    try {
        const pdfDir = path.join(__dirname, '../../exports/pdf');
        const docxDir = path.join(__dirname, '../../exports/docx');

        const pdfFiles = await getFilesFromDir(pdfDir, 'pdf');
        const docxFiles = await getFilesFromDir(docxDir, 'docx');

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: {
                pdf: pdfFiles,
                docx: docxFiles
            }
        });

    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Download exported file
exports.downloadExport = async (req, res, next) => {
    try {
        const { type, filename } = req.params;

        // Validate type
        if (!['pdf', 'docx'].includes(type)) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'Invalid export type'
            });
        }

        const filepath = path.join(__dirname, `../../exports/${type}`, filename);

        // Security check
        if (!filepath.startsWith(path.join(__dirname, '../../exports'))) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'Invalid file path'
            });
        }

        // Check if file exists
        if (!await fs.pathExists(filepath)) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'File not found'
            });
        }

        // Send file
        const contentType = type === 'pdf'
            ? 'application/pdf'
            : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

        fs.createReadStream(filepath).pipe(res);

    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Delete exported file
exports.deleteExport = async (req, res, next) => {
    try {
        const { type, filename } = req.params;

        // Validate type
        if (!['pdf', 'docx'].includes(type)) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'Invalid export type'
            });
        }

        const filepath = path.join(__dirname, `../../exports/${type}`, filename);

        // Security check
        if (!filepath.startsWith(path.join(__dirname, '../../exports'))) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'Invalid file path'
            });
        }

        // Delete file
        if (await fs.pathExists(filepath)) {
            await fs.remove(filepath);
            logger.info('Export file deleted', { type, filename });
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

// Helper: Get files from directory with metadata
async function getFilesFromDir(dir, type) {
    if (!await fs.pathExists(dir)) {
        return [];
    }

    const files = await fs.readdir(dir);
    const fileInfos = [];

    for (const file of files) {
        const filepath = path.join(dir, file);
        const stat = await fs.stat(filepath);

        if (stat.isFile()) {
            fileInfos.push({
                name: file,
                type,
                size: stat.size,
                created: stat.birthtime,
                modified: stat.mtime,
                url: `/exports/${type}/${file}`
            });
        }
    }

    // Sort by modified date (newest first)
    return fileInfos.sort((a, b) => b.modified - a.modified);
}