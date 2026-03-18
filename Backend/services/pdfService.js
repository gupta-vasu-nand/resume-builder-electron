const PDFDocument = require('pdfkit');
const fs = require('fs-extra');
const path = require('path');
const Mustache = require('mustache');
const logger = require('../config/logger');

class PDFService {
    constructor() {
        this.templateCache = new Map();
    }

    async generatePDF(resume, templateName = 'modern') {
        return new Promise(async (resolve, reject) => {
            try {
                const doc = new PDFDocument({
                    size: 'A4',
                    margin: 50,
                    info: {
                        Title: resume.resumeName,
                        Author: `${resume.personalInfo?.firstName || ''} ${resume.personalInfo?.lastName || ''}`.trim(),
                        Subject: 'Resume/CV',
                        Keywords: 'resume, cv, portfolio',
                        CreationDate: new Date()
                    }
                });

                const chunks = [];
                doc.on('data', chunk => chunks.push(chunk));
                doc.on('end', () => resolve(Buffer.concat(chunks)));
                doc.on('error', reject);

                // Generate content based on template
                await this.renderTemplate(doc, resume, templateName);

                doc.end();

            } catch (error) {
                logger.error('PDF generation error:', error);
                reject(error);
            }
        });
    }

    async renderTemplate(doc, resume, templateName) {
        // Get template content
        const templatePath = path.join(__dirname, `../../frontend/templates/resume/${templateName}.mustache`);
        let templateContent;

        if (this.templateCache.has(templatePath)) {
            templateContent = this.templateCache.get(templatePath);
        } else {
            templateContent = await fs.readFile(templatePath, 'utf8');
            this.templateCache.set(templatePath, templateContent);
        }

        // Prepare data
        const data = this.prepareDataForPDF(resume);

        // Render with Mustache (simplified - in production you'd want proper PDF layout)
        const rendered = Mustache.render(templateContent, data);

        // Add content to PDF
        // This is a simplified version - you'd need proper PDF layout engine
        doc.font('Helvetica').fontSize(11);

        // Header
        if (resume.personalInfo) {
            const name = `${resume.personalInfo.firstName || ''} ${resume.personalInfo.lastName || ''}`.trim();
            if (name) {
                doc.fontSize(24).font('Helvetica-Bold').text(name, { align: 'center' });
                doc.moveDown(0.5);
            }

            if (resume.personalInfo.title) {
                doc.fontSize(14).font('Helvetica').text(resume.personalInfo.title, { align: 'center' });
                doc.moveDown();
            }
        }

        // Summary
        if (resume.personalInfo?.summary) {
            doc.fontSize(12).font('Helvetica-Bold').text('Professional Summary');
            doc.moveDown(0.5);
            doc.fontSize(11).font('Helvetica').text(resume.personalInfo.summary);
            doc.moveDown();
        }

        // Experience
        if (resume.experience && resume.experience.length > 0) {
            doc.fontSize(12).font('Helvetica-Bold').text('Work Experience');
            doc.moveDown(0.5);

            for (const exp of resume.experience) {
                doc.fontSize(11).font('Helvetica-Bold').text(exp.position);
                doc.fontSize(10).font('Helvetica').text(`${exp.company} | ${this.formatDateRange(exp.startDate, exp.endDate, exp.current)}`);

                if (exp.description) {
                    doc.fontSize(10).font('Helvetica').text(exp.description);
                }

                if (exp.achievements && exp.achievements.length > 0) {
                    for (const achievement of exp.achievements) {
                        doc.fontSize(10).text(`• ${achievement}`);
                    }
                }

                doc.moveDown(0.5);
            }
        }

        // Education
        if (resume.education && resume.education.length > 0) {
            doc.fontSize(12).font('Helvetica-Bold').text('Education');
            doc.moveDown(0.5);

            for (const edu of resume.education) {
                doc.fontSize(11).font('Helvetica-Bold').text(edu.degree);
                doc.fontSize(10).font('Helvetica').text(`${edu.institution} | ${this.formatDateRange(edu.startDate, edu.endDate, edu.current)}`);

                if (edu.description) {
                    doc.fontSize(10).text(edu.description);
                }

                doc.moveDown(0.5);
            }
        }

        // Skills
        if (resume.skills && resume.skills.length > 0) {
            doc.fontSize(12).font('Helvetica-Bold').text('Skills');
            doc.moveDown(0.5);

            for (const skillGroup of resume.skills) {
                if (skillGroup.category) {
                    doc.fontSize(11).font('Helvetica-Bold').text(skillGroup.category);
                }

                if (skillGroup.items && skillGroup.items.length > 0) {
                    doc.fontSize(10).font('Helvetica').text(skillGroup.items.join(' • '));
                    doc.moveDown(0.25);
                }
            }
        }
    }

    async generateHTML(resume, templateName) {
        const templatePath = path.join(__dirname, `../../frontend/templates/resume/${templateName}.mustache`);
        const templateContent = await fs.readFile(templatePath, 'utf8');

        const data = this.prepareDataForPDF(resume);

        return Mustache.render(templateContent, data);
    }

    prepareDataForPDF(resume) {
        return {
            ...resume.toObject(),
            personalInfo: {
                ...resume.personalInfo,
                fullName: `${resume.personalInfo?.firstName || ''} ${resume.personalInfo?.lastName || ''}`.trim()
            },
            formatDate: this.formatDate,
            formatDateRange: this.formatDateRange
        };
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
}

module.exports = new PDFService();