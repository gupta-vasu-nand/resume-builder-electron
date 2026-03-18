const Resume = require('../models/Resume');
const logger = require('../config/logger');
const { validationResult } = require('express-validator');
const { HTTP_STATUS } = require('../config/constants');

// Get all resumes
exports.getAllResumes = async (req, res, next) => {
    try {
        const resumes = await Resume.find()
            .sort({ updatedAt: -1 })
            .select('resumeName documentType updatedAt template');

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: resumes
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Get single resume
exports.getResume = async (req, res, next) => {
    try {
        const resume = await Resume.findById(req.params.id);

        if (!resume) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Resume not found'
            });
        }

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: resume
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Create new resume
exports.createResume = async (req, res, next) => {
    try {
        // Validate request
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                errors: errors.array()
            });
        }

        // Ensure required fields
        const resumeData = {
            resumeName: req.body.resumeName || 'Untitled Resume',
            documentType: req.body.documentType || 'resume',
            personalInfo: req.body.personalInfo || {},
            education: req.body.education || [],
            experience: req.body.experience || [],
            skills: req.body.skills || [],
            projects: req.body.projects || [],
            certifications: req.body.certifications || [],
            publications: req.body.publications || [],
            languages: req.body.languages || [],
            social: req.body.social || [],
            portfolioGallery: req.body.portfolioGallery || [],
            template: req.body.template || {
                name: 'modern',
                primaryColor: '#2563eb',
                fontFamily: 'Inter',
                fontSize: 14,
                spacing: 'normal'
            }
        };

        const resume = new Resume(resumeData);
        await resume.save();

        logger.info('Resume created', { id: resume._id, name: resume.resumeName });

        res.status(HTTP_STATUS.CREATED).json({
            success: true,
            data: resume,
            message: 'Resume created successfully'
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Update resume
exports.updateResume = async (req, res, next) => {
    try {
        // Validate request
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                errors: errors.array()
            });
        }

        const resume = await Resume.findById(req.params.id);

        if (!resume) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Resume not found'
            });
        }

        // Update fields
        Object.keys(req.body).forEach(key => {
            if (key !== '_id' && key !== '__v' && key !== 'createdAt') {
                resume[key] = req.body[key];
            }
        });

        await resume.save();

        logger.info('Resume updated', { id: resume._id, name: resume.resumeName });

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: resume,
            message: 'Resume updated successfully'
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Delete resume
exports.deleteResume = async (req, res, next) => {
    try {
        const resume = await Resume.findByIdAndDelete(req.params.id);

        if (!resume) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Resume not found'
            });
        }

        logger.info('Resume deleted', { id: req.params.id });

        res.status(HTTP_STATUS.OK).json({
            success: true,
            message: 'Resume deleted successfully'
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Duplicate resume
exports.duplicateResume = async (req, res, next) => {
    try {
        const sourceResume = await Resume.findById(req.params.id);

        if (!sourceResume) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Resume not found'
            });
        }

        // Create new resume from source
        const resumeData = sourceResume.toObject();
        delete resumeData._id;
        delete resumeData.__v;
        delete resumeData.createdAt;
        delete resumeData.updatedAt;

        resumeData.resumeName = `${resumeData.resumeName} (Copy)`;

        const newResume = new Resume(resumeData);
        await newResume.save();

        logger.info('Resume duplicated', {
            sourceId: req.params.id,
            newId: newResume._id
        });

        res.status(HTTP_STATUS.CREATED).json({
            success: true,
            data: newResume,
            message: 'Resume duplicated successfully'
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};