import { ApiClient } from '../core/apiClient.js';
import { StateManager } from '../core/stateManager.js';
import { EventBus } from '../core/eventBus.js';
import { PersonalModule } from '../modules/personal.module.js';
import { EducationModule } from '../modules/education.module.js';
import { ExperienceModule } from '../modules/experience.module.js';
import { SkillsModule } from '../modules/skills.module.js';
import { ProjectsModule } from '../modules/projects.module.js';
import { SectionManager } from './sectionManager.js';

class BuilderController {
    constructor() {
        this.resumeId = null;
        this.resumeData = null;
        this.currentSection = 'personal';
        this.modules = {
            personal: PersonalModule,
            education: EducationModule,
            experience: ExperienceModule,
            skills: SkillsModule,
            projects: ProjectsModule
        };

        this.initialize();
    }

    async initialize() {
        // Get resume ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        this.resumeId = urlParams.get('id');

        if (!this.resumeId) {
            alert('No resume selected');
            window.location.href = '/';
            return;
        }

        // Load resume data
        await this.loadResumeData();

        // Setup event listeners
        this.setupEventListeners();

        // Initialize section manager
        SectionManager.init(this.resumeData);

        // Load initial section
        this.loadSection('personal');

        // Update UI
        this.updateResumeInfo();

        // Initialize icons
        lucide.createIcons();
    }

    async loadResumeData() {
        try {
            const response = await ApiClient.get(`/api/resume/${this.resumeId}`);
            this.resumeData = response.data;
            StateManager.setState('currentResume', this.resumeData);

            // Set up auto-save
            this.setupAutoSave();

        } catch (error) {
            console.error('Failed to load resume:', error);
            alert('Failed to load resume data');
            window.location.href = '/';
        }
    }

    setupEventListeners() {
        // Section navigation
        document.querySelectorAll('.section-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const section = e.currentTarget.dataset.section;
                this.switchSection(section);
            });
        });

        // Save button
        document.getElementById('save-btn').addEventListener('click', () => {
            this.saveResume();
        });

        // Preview button
        document.getElementById('preview-btn').addEventListener('click', () => {
            this.previewResume();
        });

        // Export button
        document.getElementById('export-btn').addEventListener('click', () => {
            this.showExportModal();
        });

        // Change template button
        document.getElementById('change-template-btn').addEventListener('click', () => {
            window.location.href = `/template-gallery.html?select=${this.resumeId}`;
        });

        // Resume name input
        document.getElementById('resume-name').addEventListener('input', (e) => {
            this.resumeData.resumeName = e.target.value;
        });

        // Event bus subscriptions
        EventBus.on('personal-info-updated', (data) => {
            this.resumeData.personalInfo = data;
            this.updateProgress();
        });

        EventBus.on('education-updated', (data) => {
            this.resumeData.education = data;
            this.updateProgress();
        });

        EventBus.on('experience-updated', (data) => {
            this.resumeData.experience = data;
            this.updateProgress();
        });

        EventBus.on('skills-updated', (data) => {
            this.resumeData.skills = data;
            this.updateProgress();
        });

        EventBus.on('projects-updated', (data) => {
            this.resumeData.projects = data;
            this.updateProgress();
        });
    }

    setupAutoSave() {
        let saveTimeout;

        EventBus.on('*', () => {
            clearTimeout(saveTimeout);
            saveTimeout = setTimeout(() => {
                this.saveResume(true);
            }, 2000);
        });
    }

    switchSection(section) {
        // Update active state
        document.querySelectorAll('.section-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${section}"]`).classList.add('active');

        // Load section
        this.loadSection(section);

        // Update tips
        this.updateTips(section);
    }

    loadSection(section) {
        this.currentSection = section;

        if (this.modules[section]) {
            this.modules[section].init(this.resumeData);
        } else {
            console.warn(`Module for section ${section} not found`);
        }
    }

    async saveResume(autoSave = false) {
        try {
            const response = await ApiClient.put(`/api/resume/${this.resumeId}`, this.resumeData);

            if (!autoSave) {
                this.showNotification('Resume saved successfully', 'success');
            }

            StateManager.setState('currentResume', response.data);

        } catch (error) {
            console.error('Failed to save resume:', error);
            if (!autoSave) {
                this.showNotification('Failed to save resume', 'error');
            }
        }
    }

    async previewResume() {
        try {
            const response = await ApiClient.get(`/api/export/preview/${this.resumeId}?template=${this.resumeData.template?.name || 'modern'}`);

            // Open preview in modal
            const modal = document.getElementById('preview-modal');
            const frame = document.getElementById('preview-frame');

            frame.srcdoc = response;
            modal.classList.add('active');

        } catch (error) {
            console.error('Failed to generate preview:', error);
            this.showNotification('Failed to generate preview', 'error');
        }
    }

    showExportModal() {
        const modal = document.getElementById('export-modal');
        modal.classList.add('active');
    }

    async exportAs(format) {
        try {
            const response = await ApiClient.get(`/api/export/${format}/${this.resumeId}`, null, {
                responseType: 'blob'
            });

            // Download file
            const blob = new Blob([response], {
                type: format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${this.resumeData.resumeName.replace(/\s+/g, '_')}.${format}`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            this.closeExportModal();
            this.showNotification(`Resume exported as ${format.toUpperCase()}`, 'success');

        } catch (error) {
            console.error('Export failed:', error);
            this.showNotification('Export failed', 'error');
        }
    }

    updateResumeInfo() {
        document.getElementById('resume-name').value = this.resumeData.resumeName || 'Untitled Resume';
        document.getElementById('document-type').textContent =
            this.resumeData.documentType?.charAt(0).toUpperCase() + this.resumeData.documentType?.slice(1) || 'Resume';

        // Update template info
        const templateInfo = document.querySelector('.selected-template');
        if (templateInfo && this.resumeData.template) {
            const img = templateInfo.querySelector('img');
            const span = templateInfo.querySelector('span');

            img.src = `/template-images/${this.resumeData.template.name}.png`;
            span.textContent = this.resumeData.template.name?.charAt(0).toUpperCase() + this.resumeData.template.name?.slice(1) || 'Modern';
        }
    }

    updateProgress() {
        const totalSections = 10; // Total number of sections
        let completed = 0;

        // Check each section for data
        if (this.resumeData.personalInfo?.firstName) completed++;
        if (this.resumeData.education?.length > 0) completed++;
        if (this.resumeData.experience?.length > 0) completed++;
        if (this.resumeData.skills?.length > 0) completed++;
        if (this.resumeData.projects?.length > 0) completed++;
        if (this.resumeData.certifications?.length > 0) completed++;
        if (this.resumeData.publications?.length > 0) completed++;
        if (this.resumeData.languages?.length > 0) completed++;
        if (this.resumeData.social?.length > 0) completed++;
        if (this.resumeData.portfolioGallery?.length > 0) completed++;

        const percentage = (completed / totalSections) * 100;

        document.getElementById('progress-fill').style.width = `${percentage}%`;
        document.getElementById('completed-sections').textContent = completed;
    }

    updateTips(section) {
        const tipsContent = document.getElementById('section-tips');
        const tips = this.getSectionTips(section);

        tipsContent.innerHTML = tips.map(tip => `
            <div class="tip-card">
                <h4>${tip.title}</h4>
                <p>${tip.content}</p>
            </div>
        `).join('');
    }

    getSectionTips(section) {
        const tips = {
            personal: [
                {
                    title: 'Professional Email',
                    content: 'Use a professional email address (e.g., firstname.lastname@email.com)'
                },
                {
                    title: 'Profile Photo',
                    content: 'Add a professional headshot with good lighting and neutral background'
                },
                {
                    title: 'Summary',
                    content: 'Keep your summary concise (3-4 sentences) and highlight your key strengths'
                }
            ],
            education: [
                {
                    title: 'Relevant Coursework',
                    content: 'Include relevant coursework that showcases your skills'
                },
                {
                    title: 'GPA',
                    content: 'Only include GPA if it\'s 3.0 or higher'
                }
            ],
            experience: [
                {
                    title: 'Action Verbs',
                    content: 'Start bullet points with strong action verbs (e.g., "Developed", "Led", "Implemented")'
                },
                {
                    title: 'Quantify Results',
                    content: 'Use numbers to highlight your achievements (e.g., "Increased sales by 20%")'
                }
            ],
            skills: [
                {
                    title: 'Relevant Skills',
                    content: 'List skills that are relevant to your target job'
                },
                {
                    title: 'Skill Levels',
                    content: 'Be honest about your proficiency levels'
                }
            ],
            projects: [
                {
                    title: 'Project Impact',
                    content: 'Describe the impact and results of your projects'
                },
                {
                    title: 'Technologies',
                    content: 'List the technologies and tools you used'
                }
            ]
        };

        return tips[section] || [
            {
                title: 'Complete Information',
                content: 'Fill in all relevant fields to create a comprehensive resume'
            }
        ];
    }

    showNotification(message, type) {
        // Simple alert for now - can be enhanced with toast notifications
        alert(message);
    }

    closeExportModal() {
        document.getElementById('export-modal').classList.remove('active');
    }
}

// Make functions available globally
window.exportAs = (format) => {
    if (window.builderController) {
        window.builderController.exportAs(format);
    }
};

window.closePreview = () => {
    document.getElementById('preview-modal').classList.remove('active');
};

window.closeExportModal = () => {
    document.getElementById('export-modal').classList.remove('active');
};

// Initialize builder
document.addEventListener('DOMContentLoaded', () => {
    window.builderController = new BuilderController();
});