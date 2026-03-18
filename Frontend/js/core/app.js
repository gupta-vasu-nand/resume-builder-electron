import { StateManager } from './stateManager.js';
import { EventBus } from './eventBus.js';
import { ApiClient } from './apiClient.js';

// Initialize Lucide icons
lucide.createIcons();

// App initialization
class App {
    constructor() {
        this.state = StateManager;
        this.events = EventBus;
        this.api = ApiClient;

        this.initialize();
    }

    async initialize() {
        console.log('Initializing Resume Builder App...');

        // Check server health
        await this.checkHealth();

        // Load initial data
        await this.loadDashboard();

        // Setup event listeners
        this.setupEventListeners();

        // Initialize UI components
        this.initializeUI();

        // Show welcome message
        this.showToast('Welcome to Resume Builder Pro', 'info');
    }

    async checkHealth() {
        try {
            const response = await this.api.get('/api/health');
            if (response.status === 'healthy') {
                console.log('Server connection established');
            }
        } catch (error) {
            console.error('Server connection failed:', error);
            this.showToast('Failed to connect to server', 'error');
        }
    }

    async loadDashboard() {
        try {
            // Load resumes
            const resumes = await this.api.get('/api/resume');
            this.state.setState('resumes', resumes.data);

            // Update stats
            this.updateStats(resumes.data);

            // Render recent resumes
            this.renderRecentResumes(resumes.data.slice(0, 6));

            // Load exports
            const exports = await this.api.get('/api/export/files');
            this.state.setState('exports', exports.data);

            // Update export count
            const totalExports = (exports.data.pdf?.length || 0) + (exports.data.docx?.length || 0);
            document.getElementById('total-exports').textContent = totalExports;

        } catch (error) {
            console.error('Failed to load dashboard:', error);
            this.showToast('Failed to load dashboard data', 'error');
        }
    }

    updateStats(resumes) {
        document.getElementById('total-resumes').textContent = resumes.length;

        if (resumes.length > 0) {
            const lastEdited = new Date(resumes[0].updatedAt).toLocaleDateString();
            document.getElementById('last-edited').textContent = lastEdited;
        }
    }

    renderRecentResumes(resumes) {
        const container = document.getElementById('recent-resumes');

        if (resumes.length === 0) {
            container.innerHTML = '<p class="no-data">No resumes yet. Create your first one!</p>';
            return;
        }

        container.innerHTML = resumes.map(resume => `
            <div class="resume-card" onclick="app.openResume('${resume._id}')">
                <div class="resume-icon">
                    <i data-lucide="file-text"></i>
                </div>
                <div class="resume-info">
                    <div class="resume-name">${resume.resumeName}</div>
                    <div class="resume-meta">
                        <span>${resume.documentType}</span>
                        <span>${new Date(resume.updatedAt).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        `).join('');

        lucide.createIcons();
    }

    setupEventListeners() {
        // New resume button
        document.getElementById('new-resume-btn').addEventListener('click', () => {
            this.openNewResumeModal();
        });

        // My resumes link
        document.getElementById('my-resumes').addEventListener('click', (e) => {
            e.preventDefault();
            this.showMyResumes();
        });

        // Exports link
        document.getElementById('exports').addEventListener('click', (e) => {
            e.preventDefault();
            this.showExports();
        });

        // Settings button
        document.getElementById('settings-btn').addEventListener('click', () => {
            this.showSettings();
        });

        // Template cards
        document.querySelectorAll('.template-card').forEach(card => {
            card.addEventListener('click', () => {
                const template = card.dataset.template;
                this.createWithTemplate(template);
            });
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            const modal = document.getElementById('new-resume-modal');
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    initializeUI() {
        // Initialize any tooltips or other UI components
    }

    openNewResumeModal() {
        const modal = document.getElementById('new-resume-modal');
        modal.classList.add('active');

        // Load templates for selection
        this.loadTemplateOptions();
    }

    async loadTemplateOptions() {
        try {
            const templates = await this.api.get('/api/templates');
            const container = document.getElementById('template-options');

            container.innerHTML = templates.data.map(template => `
                <div class="template-option" data-template="${template.name}" data-category="${template.category}">
                    <img src="${template.preview || '/template-images/placeholder.png'}" 
                         alt="${template.displayName}">
                    <span>${template.displayName}</span>
                </div>
            `).join('');

            // Add click handlers
            document.querySelectorAll('.template-option').forEach(option => {
                option.addEventListener('click', () => {
                    document.querySelectorAll('.template-option').forEach(opt =>
                        opt.classList.remove('selected'));
                    option.classList.add('selected');
                });
            });

        } catch (error) {
            console.error('Failed to load templates:', error);
        }
    }

    async createNewResume() {
        const name = document.getElementById('resume-name').value;
        const type = document.getElementById('document-type').value;
        const selectedTemplate = document.querySelector('.template-option.selected');

        if (!name) {
            this.showToast('Please enter a resume name', 'warning');
            return;
        }

        if (!selectedTemplate) {
            this.showToast('Please select a template', 'warning');
            return;
        }

        const template = selectedTemplate.dataset.template;

        try {
            const resume = await this.api.post('/api/resume', {
                resumeName: name,
                documentType: type,
                template: {
                    name: template
                }
            });

            this.closeModal();
            this.showToast('Resume created successfully!', 'success');

            // Navigate to builder
            window.location.href = `/builder.html?id=${resume.data._id}`;

        } catch (error) {
            console.error('Failed to create resume:', error);
            this.showToast('Failed to create resume', 'error');
        }
    }

    closeModal() {
        const modal = document.getElementById('new-resume-modal');
        modal.classList.remove('active');

        // Reset form
        document.getElementById('new-resume-form').reset();
        document.querySelectorAll('.template-option').forEach(opt =>
            opt.classList.remove('selected'));
    }

    openResume(id) {
        window.location.href = `/builder.html?id=${id}`;
    }

    createWithTemplate(template) {
        document.getElementById('new-resume-btn').click();

        // Select the template
        setTimeout(() => {
            const option = document.querySelector(`[data-template="${template}"]`);
            if (option) {
                option.click();
            }
        }, 100);
    }

    async showMyResumes() {
        // Navigate to resumes list view
        window.location.href = '/builder.html?view=all';
    }

    async showExports() {
        try {
            const exports = await this.api.get('/api/export/files');

            // Show exports in a modal or navigate to exports view
            console.log('Exports:', exports.data);

            this.showToast('Check console for exports list', 'info');

        } catch (error) {
            console.error('Failed to load exports:', error);
            this.showToast('Failed to load exports', 'error');
        }
    }

    showSettings() {
        this.showToast('Settings panel coming soon', 'info');
    }

    showToast(message, type = 'info') {
        // Create toast container if it doesn't exist
        let container = document.querySelector('.toast-container');
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }

        // Create toast
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icons = {
            success: 'check-circle',
            error: 'alert-circle',
            warning: 'alert-triangle',
            info: 'info'
        };

        toast.innerHTML = `
            <i data-lucide="${icons[type]}" class="toast-icon"></i>
            <div class="toast-content">
                <div class="toast-title">${type.charAt(0).toUpperCase() + type.slice(1)}</div>
                <div class="toast-message">${message}</div>
            </div>
        `;

        container.appendChild(toast);
        lucide.createIcons();

        // Remove after 3 seconds
        setTimeout(() => {
            toast.remove();
            if (container.children.length === 0) {
                container.remove();
            }
        }, 3000);
    }
}

// Initialize app
const app = new App();
window.app = app; // For debugging
window.createNewResume = () => app.createNewResume();
window.closeModal = () => app.closeModal();