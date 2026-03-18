const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    AlignmentType,
    BorderStyle,
    WidthType,
    SectionType,
    PageOrientation
} = require('docx');
const fs = require('fs-extra');
const path = require('path');
const logger = require('../config/logger');

class DOCXService {
    async generateDOCX(resume) {
        try {
            const children = [];

            // Add header with name and title
            if (resume.personalInfo) {
                const name = `${resume.personalInfo.firstName || ''} ${resume.personalInfo.lastName || ''}`.trim();
                if (name) {
                    children.push(
                        new Paragraph({
                            text: name,
                            heading: HeadingLevel.HEADING_1,
                            alignment: AlignmentType.CENTER,
                            spacing: { after: 200 }
                        })
                    );
                }

                if (resume.personalInfo.title) {
                    children.push(
                        new Paragraph({
                            text: resume.personalInfo.title,
                            alignment: AlignmentType.CENTER,
                            spacing: { after: 200 }
                        })
                    );
                }

                // Contact info
                const contactItems = [];
                if (resume.personalInfo.email) contactItems.push(resume.personalInfo.email);
                if (resume.personalInfo.phone) contactItems.push(resume.personalInfo.phone);
                if (resume.personalInfo.address) contactItems.push(resume.personalInfo.address);

                if (contactItems.length > 0) {
                    children.push(
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: contactItems.join(' | '),
                                    size: 24
                                })
                            ],
                            alignment: AlignmentType.CENTER,
                            spacing: { after: 200 }
                        })
                    );
                }
            }

            // Summary
            if (resume.personalInfo?.summary) {
                children.push(
                    new Paragraph({
                        text: 'PROFESSIONAL SUMMARY',
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 }
                    }),
                    new Paragraph({
                        text: resume.personalInfo.summary,
                        spacing: { after: 200 }
                    })
                );
            }

            // Experience
            if (resume.experience && resume.experience.length > 0) {
                children.push(
                    new Paragraph({
                        text: 'WORK EXPERIENCE',
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 }
                    })
                );

                for (const exp of resume.experience) {
                    children.push(
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: exp.position,
                                    bold: true,
                                    size: 28
                                })
                            ],
                            spacing: { after: 80 }
                        }),
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: `${exp.company} | ${this.formatDateRange(exp.startDate, exp.endDate, exp.current)}`,
                                    italics: true,
                                    size: 24
                                })
                            ],
                            spacing: { after: 120 }
                        })
                    );

                    if (exp.description) {
                        children.push(
                            new Paragraph({
                                text: exp.description,
                                spacing: { after: 80 }
                            })
                        );
                    }

                    if (exp.achievements && exp.achievements.length > 0) {
                        for (const achievement of exp.achievements) {
                            children.push(
                                new Paragraph({
                                    text: `• ${achievement}`,
                                    indent: { left: 360 },
                                    spacing: { after: 40 }
                                })
                            );
                        }
                    }

                    children.push(new Paragraph({})); // Empty line between entries
                }
            }

            // Education
            if (resume.education && resume.education.length > 0) {
                children.push(
                    new Paragraph({
                        text: 'EDUCATION',
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 }
                    })
                );

                for (const edu of resume.education) {
                    children.push(
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: edu.degree,
                                    bold: true,
                                    size: 28
                                })
                            ],
                            spacing: { after: 80 }
                        }),
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: `${edu.institution} | ${this.formatDateRange(edu.startDate, edu.endDate, edu.current)}`,
                                    italics: true,
                                    size: 24
                                })
                            ],
                            spacing: { after: 120 }
                        })
                    );

                    if (edu.description) {
                        children.push(
                            new Paragraph({
                                text: edu.description,
                                spacing: { after: 80 }
                            })
                        );
                    }

                    children.push(new Paragraph({}));
                }
            }

            // Skills
            if (resume.skills && resume.skills.length > 0) {
                children.push(
                    new Paragraph({
                        text: 'SKILLS',
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 }
                    })
                );

                for (const skillGroup of resume.skills) {
                    if (skillGroup.category) {
                        children.push(
                            new Paragraph({
                                children: [
                                    new TextRun({
                                        text: skillGroup.category,
                                        bold: true,
                                        size: 24
                                    })
                                ],
                                spacing: { after: 80 }
                            })
                        );
                    }

                    if (skillGroup.items && skillGroup.items.length > 0) {
                        children.push(
                            new Paragraph({
                                text: skillGroup.items.join(' • '),
                                spacing: { after: 120 }
                            })
                        );
                    }
                }
            }

            // Projects
            if (resume.projects && resume.projects.length > 0) {
                children.push(
                    new Paragraph({
                        text: 'PROJECTS',
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 }
                    })
                );

                for (const project of resume.projects) {
                    children.push(
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: project.name,
                                    bold: true,
                                    size: 28
                                })
                            ],
                            spacing: { after: 80 }
                        })
                    );

                    if (project.role) {
                        children.push(
                            new Paragraph({
                                children: [
                                    new TextRun({
                                        text: `Role: ${project.role}`,
                                        italics: true,
                                        size: 24
                                    })
                                ],
                                spacing: { after: 80 }
                            })
                        );
                    }

                    if (project.description) {
                        children.push(
                            new Paragraph({
                                text: project.description,
                                spacing: { after: 80 }
                            })
                        );
                    }

                    if (project.technologies && project.technologies.length > 0) {
                        children.push(
                            new Paragraph({
                                text: `Technologies: ${project.technologies.join(', ')}`,
                                spacing: { after: 120 }
                            })
                        );
                    }
                }
            }

            // Certifications
            if (resume.certifications && resume.certifications.length > 0) {
                children.push(
                    new Paragraph({
                        text: 'CERTIFICATIONS',
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 }
                    })
                );

                for (const cert of resume.certifications) {
                    children.push(
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: cert.name,
                                    bold: true,
                                    size: 28
                                })
                            ],
                            spacing: { after: 80 }
                        }),
                        new Paragraph({
                            children: [
                                new TextRun({
                                    text: `${cert.organization} | Issued: ${this.formatDate(cert.issueDate)}`,
                                    italics: true,
                                    size: 24
                                })
                            ],
                            spacing: { after: 80 }
                        })
                    );

                    if (cert.credentialId) {
                        children.push(
                            new Paragraph({
                                text: `Credential ID: ${cert.credentialId}`,
                                spacing: { after: 120 }
                            })
                        );
                    }
                }
            }

            // Languages
            if (resume.languages && resume.languages.length > 0) {
                children.push(
                    new Paragraph({
                        text: 'LANGUAGES',
                        heading: HeadingLevel.HEADING_2,
                        spacing: { before: 400, after: 200 }
                    })
                );

                for (const lang of resume.languages) {
                    children.push(
                        new Paragraph({
                            text: `${lang.name} - ${lang.proficiency}`,
                            spacing: { after: 80 }
                        })
                    );
                }
            }

            // Create document
            const doc = new Document({
                sections: [{
                    properties: {
                        page: {
                            margin: {
                                top: 1440,  // 1 inch in twips
                                right: 1440,
                                bottom: 1440,
                                left: 1440
                            }
                        }
                    },
                    children: children
                }]
            });

            // Generate buffer
            return await Packer.toBuffer(doc);

        } catch (error) {
            logger.error('DOCX generation error:', error);
            throw error;
        }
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

module.exports = new DOCXService();