const fs = require('fs-extra');
const path = require('path');
const Mustache = require('mustache');
const logger = require('../config/logger');
const { HTTP_STATUS } = require('../config/constants');

const TEMPLATE_DIR = path.join(__dirname, '../../frontend/templates');
const IMAGE_DIR = path.join(__dirname, '../../frontend/template-images');

// Get all templates
exports.getTemplates = async (req, res, next) => {
    try {
        const templates = [];
        const categories = ['resume', 'cv', 'portfolio'];

        for (const category of categories) {
            const categoryPath = path.join(TEMPLATE_DIR, category);

            if (await fs.pathExists(categoryPath)) {
                const files = await fs.readdir(categoryPath);

                for (const file of files) {
                    if (file.endsWith('.mustache')) {
                        const templateName = file.replace('.mustache', '');
                        const previewPath = path.join(IMAGE_DIR, `${templateName}.png`);
                        const previewExists = await fs.pathExists(previewPath);

                        // Parse template metadata from file
                        const templateContent = await fs.readFile(path.join(categoryPath, file), 'utf8');
                        const metadata = parseTemplateMetadata(templateContent);

                        templates.push({
                            name: templateName,
                            category,
                            displayName: metadata.name || templateName,
                            description: metadata.description || '',
                            preview: previewExists ? `/template-images/${templateName}.png` : null,
                            isDefault: metadata.isDefault || false
                        });
                    }
                }
            }
        }

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: templates
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Get specific template
exports.getTemplate = async (req, res, next) => {
    try {
        const { name } = req.params;
        const { category = 'resume' } = req.query;

        const templatePath = path.join(TEMPLATE_DIR, category, `${name}.mustache`);

        if (!await fs.pathExists(templatePath)) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Template not found'
            });
        }

        const templateContent = await fs.readFile(templatePath, 'utf8');

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: {
                name,
                category,
                content: templateContent
            }
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Render template with data
exports.renderTemplate = async (req, res, next) => {
    try {
        const { name } = req.params;
        const { category = 'resume', data } = req.body;

        const templatePath = path.join(TEMPLATE_DIR, category, `${name}.mustache`);

        if (!await fs.pathExists(templatePath)) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: 'Template not found'
            });
        }

        const templateContent = await fs.readFile(templatePath, 'utf8');

        // Prepare data for Mustache
        const viewData = prepareDataForTemplate(data);

        // Render template
        const rendered = Mustache.render(templateContent, viewData);

        res.status(HTTP_STATUS.OK).json({
            success: true,
            data: {
                html: rendered
            }
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Save custom template
exports.saveTemplate = async (req, res, next) => {
    try {
        const { name, category, content, preview } = req.body;

        if (!name || !category || !content) {
            return res.status(HTTP_STATUS.BAD_REQUEST).json({
                success: false,
                message: 'Name, category, and content are required'
            });
        }

        // Sanitize filename
        const safeName = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
        const templatePath = path.join(TEMPLATE_DIR, category, `${safeName}.mustache`);

        // Save template
        await fs.writeFile(templatePath, content);

        // Save preview if provided
        if (preview) {
            const base64Data = preview.replace(/^data:image\/png;base64,/, '');
            const previewPath = path.join(IMAGE_DIR, `${safeName}.png`);
            await fs.writeFile(previewPath, base64Data, 'base64');
        }

        logger.info('Template saved', { name: safeName, category });

        res.status(HTTP_STATUS.CREATED).json({
            success: true,
            data: {
                name: safeName,
                category
            },
            message: 'Template saved successfully'
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Delete template
exports.deleteTemplate = async (req, res, next) => {
    try {
        const { name } = req.params;
        const { category = 'resume' } = req.query;

        const templatePath = path.join(TEMPLATE_DIR, category, `${name}.mustache`);
        const previewPath = path.join(IMAGE_DIR, `${name}.png`);

        // Delete template file
        if (await fs.pathExists(templatePath)) {
            await fs.remove(templatePath);
        }

        // Delete preview if exists
        if (await fs.pathExists(previewPath)) {
            await fs.remove(previewPath);
        }

        logger.info('Template deleted', { name, category });

        res.status(HTTP_STATUS.OK).json({
            success: true,
            message: 'Template deleted successfully'
        });
    } catch (error) {
        logger.logError(error, req);
        next(error);
    }
};

// Helper: Parse template metadata from comments
function parseTemplateMetadata(content) {
    const metadata = {
        name: '',
        description: '',
        isDefault: false
    };

    const nameMatch = content.match(/<!--\s*name:\s*(.+?)\s*-->/i);
    if (nameMatch) {
        metadata.name = nameMatch[1].trim();
    }

    const descMatch = content.match(/<!--\s*description:\s*(.+?)\s*-->/i);
    if (descMatch) {
        metadata.description = descMatch[1].trim();
    }

    const defaultMatch = content.match(/<!--\s*default:\s*(true|false)\s*-->/i);
    if (defaultMatch) {
        metadata.isDefault = defaultMatch[1].toLowerCase() === 'true';
    }

    return metadata;
}

// Helper: Prepare data for Mustache rendering
function prepareDataForTemplate(data) {
    // Clone data to avoid mutations
    const prepared = JSON.parse(JSON.stringify(data));

    // Format dates
    if (prepared.personalInfo?.dateOfBirth) {
        prepared.personalInfo.dateOfBirth = new Date(prepared.personalInfo.dateOfBirth).toLocaleDateString();
    }

    // Format education dates
    if (prepared.education) {
        prepared.education = prepared.education.map(edu => ({
            ...edu,
            startDate: edu.startDate ? new Date(edu.startDate).toLocaleDateString() : '',
            endDate: edu.endDate ? new Date(edu.endDate).toLocaleDateString() : 'Present'
        }));
    }

    // Format experience dates
    if (prepared.experience) {
        prepared.experience = prepared.experience.map(exp => ({
            ...exp,
            startDate: exp.startDate ? new Date(exp.startDate).toLocaleDateString() : '',
            endDate: exp.endDate ? new Date(exp.endDate).toLocaleDateString() : 'Present'
        }));
    }

    // Add computed fields
    prepared.hasEducation = prepared.education && prepared.education.length > 0;
    prepared.hasExperience = prepared.experience && prepared.experience.length > 0;
    prepared.hasSkills = prepared.skills && prepared.skills.length > 0;
    prepared.hasProjects = prepared.projects && prepared.projects.length > 0;
    prepared.hasCertifications = prepared.certifications && prepared.certifications.length > 0;
    prepared.hasPublications = prepared.publications && prepared.publications.length > 0;
    prepared.hasLanguages = prepared.languages && prepared.languages.length > 0;
    prepared.hasSocial = prepared.social && prepared.social.length > 0;
    prepared.hasPortfolio = prepared.portfolioGallery && prepared.portfolioGallery.length > 0;

    // Calculate totals
    prepared.totalYearsExperience = calculateTotalExperience(prepared.experience);

    return prepared;
}

// Helper: Calculate total years of experience
function calculateTotalExperience(experiences) {
    if (!experiences || experiences.length === 0) return 0;

    let totalMonths = 0;
    const now = new Date();

    for (const exp of experiences) {
        const start = exp.startDate ? new Date(exp.startDate) : now;
        const end = exp.endDate ? new Date(exp.endDate) : now;

        if (start <= end) {
            const months = (end.getFullYear() - start.getFullYear()) * 12 +
                (end.getMonth() - start.getMonth());
            totalMonths += Math.max(0, months);
        }
    }

    return Math.round(totalMonths / 12 * 10) / 10; // Round to 1 decimal
}