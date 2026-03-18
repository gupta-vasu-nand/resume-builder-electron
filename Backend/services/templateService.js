const fs = require('fs-extra');
const path = require('path');
const Mustache = require('mustache');
const logger = require('../config/logger');

class TemplateService {
    constructor() {
        this.templateCache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    }

    async getTemplate(name, category = 'resume') {
        const cacheKey = `${category}/${name}`;
        const cached = this.templateCache.get(cacheKey);

        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.content;
        }

        const templatePath = path.join(__dirname, `../../frontend/templates/${category}/${name}.mustache`);

        if (!await fs.pathExists(templatePath)) {
            throw new Error(`Template not found: ${name}`);
        }

        const content = await fs.readFile(templatePath, 'utf8');

        this.templateCache.set(cacheKey, {
            content,
            timestamp: Date.now()
        });

        return content;
    }

    async renderTemplate(name, data, category = 'resume') {
        const template = await this.getTemplate(name, category);

        // Prepare data with helpers
        const viewData = this.prepareData(data);

        // Add custom helpers
        const helpers = {
            formatDate: () => (text, render) => {
                const date = render(text);
                return this.formatDate(date);
            },
            formatDateRange: () => (text, render) => {
                const [start, end, current] = render(text).split('|');
                return this.formatDateRange(start, end, current === 'true');
            },
            ifEquals: () => (text, render) => {
                const [arg1, arg2, content] = render(text).split('||');
                return arg1 === arg2 ? content : '';
            },
            toUpperCase: () => (text, render) => {
                return render(text).toUpperCase();
            },
            toLowerCase: () => (text, render) => {
                return render(text).toLowerCase();
            },
            capitalize: () => (text, render) => {
                const str = render(text);
                return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
            }
        };

        return Mustache.render(template, { ...viewData, ...helpers });
    }

    async getTemplateList(category = null) {
        const templates = [];
        const baseDir = path.join(__dirname, '../../frontend/templates');

        const categories = category ? [category] : ['resume', 'cv', 'portfolio'];

        for (const cat of categories) {
            const catPath = path.join(baseDir, cat);

            if (await fs.pathExists(catPath)) {
                const files = await fs.readdir(catPath);

                for (const file of files) {
                    if (file.endsWith('.mustache')) {
                        const name = file.replace('.mustache', '');
                        const previewPath = path.join(__dirname, `../../frontend/template-images/${name}.png`);
                        const hasPreview = await fs.pathExists(previewPath);

                        // Read template for metadata
                        const content = await fs.readFile(path.join(catPath, file), 'utf8');
                        const metadata = this.extractMetadata(content);

                        templates.push({
                            name,
                            category: cat,
                            displayName: metadata.name || this.formatName(name),
                            description: metadata.description || '',
                            preview: hasPreview ? `/template-images/${name}.png` : null,
                            isDefault: metadata.isDefault || false,
                            tags: metadata.tags || []
                        });
                    }
                }
            }
        }

        return templates;
    }

    async saveTemplate(name, category, content, preview = null) {
        // Sanitize name
        const safeName = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
        const templatePath = path.join(__dirname, `../../frontend/templates/${category}/${safeName}.mustache`);

        // Ensure directory exists
        await fs.ensureDir(path.dirname(templatePath));

        // Save template
        await fs.writeFile(templatePath, content);

        // Save preview if provided
        if (preview) {
            const previewPath = path.join(__dirname, `../../frontend/template-images/${safeName}.png`);
            await fs.ensureDir(path.dirname(previewPath));

            // Remove data URL prefix if present
            const base64Data = preview.replace(/^data:image\/\w+;base64,/, '');
            await fs.writeFile(previewPath, base64Data, 'base64');
        }

        // Clear cache
        this.clearCache();

        return {
            name: safeName,
            category,
            path: templatePath
        };
    }

    async deleteTemplate(name, category) {
        const templatePath = path.join(__dirname, `../../frontend/templates/${category}/${name}.mustache`);
        const previewPath = path.join(__dirname, `../../frontend/template-images/${name}.png`);

        if (await fs.pathExists(templatePath)) {
            await fs.remove(templatePath);
        }

        if (await fs.pathExists(previewPath)) {
            await fs.remove(previewPath);
        }

        // Clear cache
        this.clearCache();
    }

    prepareData(data) {
        const prepared = JSON.parse(JSON.stringify(data));

        // Format dates
        if (prepared.personalInfo?.dateOfBirth) {
            prepared.personalInfo.dateOfBirth = this.formatDate(prepared.personalInfo.dateOfBirth);
        }

        // Format education dates
        if (prepared.education) {
            prepared.education = prepared.education.map(edu => ({
                ...edu,
                startDate: edu.startDate ? this.formatDate(edu.startDate) : '',
                endDate: edu.endDate ? this.formatDate(edu.endDate) : 'Present',
                dateRange: this.formatDateRange(edu.startDate, edu.endDate, edu.current)
            }));
        }

        // Format experience dates
        if (prepared.experience) {
            prepared.experience = prepared.experience.map(exp => ({
                ...exp,
                startDate: exp.startDate ? this.formatDate(exp.startDate) : '',
                endDate: exp.endDate ? this.formatDate(exp.endDate) : 'Present',
                dateRange: this.formatDateRange(exp.startDate, exp.endDate, exp.current)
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

        // Full name
        if (prepared.personalInfo) {
            prepared.personalInfo.fullName =
                `${prepared.personalInfo.firstName || ''} ${prepared.personalInfo.lastName || ''}`.trim();
        }

        return prepared;
    }

    formatDate(date) {
        if (!date) return '';
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short'
        });
    }

    formatDateRange(start, end, current = false) {
        const startStr = this.formatDate(start);
        const endStr = current ? 'Present' : this.formatDate(end);
        return `${startStr} - ${endStr}`;
    }

    extractMetadata(content) {
        const metadata = {
            name: '',
            description: '',
            isDefault: false,
            tags: []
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

        const tagsMatch = content.match(/<!--\s*tags:\s*(.+?)\s*-->/i);
        if (tagsMatch) {
            metadata.tags = tagsMatch[1].split(',').map(tag => tag.trim());
        }

        return metadata;
    }

    formatName(name) {
        return name
            .split('-')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    clearCache() {
        this.templateCache.clear();
        logger.info('Template cache cleared');
    }
}

module.exports = new TemplateService();