import { ApiClient } from '../core/apiClient.js';

class TemplateGallery {
    constructor() {
        this.templates = [];
        this.selectedTemplate = null;
        this.currentFilter = 'all';

        this.initialize();
    }

    async initialize() {
        await this.loadTemplates();
        this.setupEventListeners();
        this.render();

        // Check if we're in select mode
        const urlParams = new URLSearchParams(window.location.search);
        const resumeId = urlParams.get('select');
        if (resumeId) {
            this.resumeId = resumeId;
        }
    }

    async loadTemplates() {
        try {
            const response = await ApiClient.get('/api/templates');
            this.templates = response.data;
        } catch (error) {
            console.error('Failed to load templates:', error);
            this.showNotification('Failed to load templates', 'error');
        }
    }

    setupEventListeners() {
        // Category filter
        document.getElementById('category-filter').addEventListener('change', (e) => {
            this.currentFilter = e.target.value;
            this.render();
        });

        // Import template button
        document.getElementById('import-template').addEventListener('click', () => {
            this.showImportModal();
        });

        // My resumes link
        document.getElementById('my-resumes').addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = '/';
        });

        // Exports link
        document.getElementById('exports').addEventListener('click', (e) => {
            e.preventDefault();
            // Show exports modal or navigate
        });
    }

    render() {
        const grid = document.getElementById('templates-grid');

        if (this.templates.length === 0) {
            grid.innerHTML = this.getEmptyState();
            return;
        }

        const filtered = this.filterTemplates();

        if (filtered.length === 0) {
            grid.innerHTML = this.getNoResultsState();
            return;
        }

        grid.innerHTML = filtered.map(template => this.renderTemplateCard(template)).join('');

        // Attach click handlers
        grid.querySelectorAll('.template-card').forEach(card => {
            card.addEventListener('click', () => {
                const name = card.dataset.template;
                const category = card.dataset.category;
                this.showTemplateDetail(name, category);
            });
        });

        lucide.createIcons();
    }

    renderTemplateCard(template) {
        return `
            <div class="template-card" data-template="${template.name}" data-category="${template.category}">
                <div class="template-preview">
                    <img src="${template.preview || '/template-images/placeholder.png'}" 
                         alt="${template.displayName}">
                    <div class="template-overlay">
                        <button class="btn btn-primary btn-sm">View Details</button>
                    </div>
                </div>
                <div class="template-info">
                    <h3>${template.displayName}</h3>
                    <div class="template-meta">
                        <span class="badge ${template.isDefault ? 'primary' : ''}">
                            ${template.category}
                        </span>
                        ${template.isDefault ? '<span class="badge primary">Default</span>' : ''}
                    </div>
                    <p class="template-description">${template.description || 'No description available'}</p>
                </div>
            </div>
        `;
    }

    filterTemplates() {
        if (this.currentFilter === 'all') {
            return this.templates;
        }
        return this.templates.filter(t => t.category === this.currentFilter);
    }

    getEmptyState() {
        return `
            <div class="no-templates">
                <i data-lucide="file-text"></i>
                <h3>No Templates Found</h3>
                <p>Get started by importing your first template</p>
                <button class="btn btn-primary" onclick="gallery.showImportModal()">
                    <i data-lucide="upload"></i>
                    Import Template
                </button>
            </div>
        `;
    }

    getNoResultsState() {
        return `
            <div class="no-templates">
                <i data-lucide="search"></i>
                <h3>No Matching Templates</h3>
                <p>Try adjusting your filter to see more templates</p>
            </div>
        `;
    }

    showTemplateDetail(name, category) {
        const template = this.templates.find(t => t.name === name && t.category === category);
        if (!template) return;

        this.selectedTemplate = template;

        const modal = document.getElementById('template-detail-modal');
        document.getElementById('modal-template-name').textContent = template.displayName;
        document.getElementById('modal-template-image').src = template.preview || '/template-images/placeholder.png';
        document.getElementById('modal-template-category').textContent = template.category;
        document.getElementById('modal-template-description').textContent =
            template.description || 'No description available';

        if (template.isDefault) {
            document.getElementById('modal-template-default').textContent = 'Default';
            document.getElementById('modal-template-default').style.display = 'inline-block';
        } else {
            document.getElementById('modal-template-default').style.display = 'none';
        }

        modal.classList.add('active');
    }

    showImportModal() {
        const modal = document.getElementById('import-modal');
        modal.classList.add('active');
    }

    async importTemplate() {
        const name = document.getElementById('template-name').value;
        const category = document.getElementById('template-category').value;
        const templateFile = document.getElementById('template-file').files[0];
        const previewFile = document.getElementById('template-preview').files[0];

        if (!name || !category || !templateFile) {
            alert('Please fill in all required fields');
            return;
        }

        try {
            // Read template file
            const templateContent = await this.readFile(templateFile);

            let previewData = null;
            if (previewFile) {
                previewData = await this.readFileAsDataURL(previewFile);
            }

            // Upload template
            await ApiClient.post('/api/templates', {
                name,
                category,
                content: templateContent,
                preview: previewData
            });

            this.closeImportModal();
            await this.loadTemplates();
            this.render();

            this.showNotification('Template imported successfully', 'success');

        } catch (error) {
            console.error('Import failed:', error);
            this.showNotification('Failed to import template', 'error');
        }
    }

    async useTemplate() {
        if (!this.selectedTemplate) return;

        if (this.resumeId) {
            // Update existing resume with template
            try {
                await ApiClient.put(`/api/resume/${this.resumeId}`, {
                    template: {
                        name: this.selectedTemplate.name
                    }
                });

                window.location.href = `/builder.html?id=${this.resumeId}`;

            } catch (error) {
                console.error('Failed to apply template:', error);
                this.showNotification('Failed to apply template', 'error');
            }
        } else {
            // Create new resume with template
            window.location.href = `/?template=${this.selectedTemplate.name}`;
        }
    }

    async previewTemplate() {
        if (!this.selectedTemplate) return;

        // Open preview in new window
        window.open(`/preview.html?template=${this.selectedTemplate.name}&category=${this.selectedTemplate.category}`, '_blank');
    }

    readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(e);
            reader.readAsText(file);
        });
    }

    readFileAsDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(e);
            reader.readAsDataURL(file);
        });
    }

    closeImportModal() {
        document.getElementById('import-modal').classList.remove('active');
        document.getElementById('import-form').reset();
    }

    showNotification(message, type) {
        // Simple alert for now
        alert(message);
    }

    renderTemplateCard(template) {
        const imageUrl = template.preview || this.getPlaceholderImage();

        return `
        <div class="template-card" data-template="${template.name}" data-category="${template.category}">
            <div class="template-preview">
                <img src="${imageUrl}" 
                     alt="${template.displayName}"
                     onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'400\\' height=\\'500\\' viewBox=\\'0 0 400 500\\'%3E%3Crect width=\\'400\\' height=\\'500\\' fill=\\'%23f0f0f0\\'/%3E%3Ctext x=\\'50\\' y=\\'250\\' font-family=\\'Arial\\' font-size=\\'20\\' fill=\\'%23999\\'%3ETemplate%3C/text%3E%3C/svg%3E'">
                <div class="template-overlay">
                    <button class="btn btn-primary btn-sm">View Details</button>
                </div>
            </div>
            <div class="template-info">
                <h3>${template.displayName}</h3>
                <div class="template-meta">
                    <span class="badge ${template.isDefault ? 'primary' : ''}">
                        ${template.category}
                    </span>
                    ${template.isDefault ? '<span class="badge primary">Default</span>' : ''}
                </div>
                <p class="template-description">${template.description || 'No description available'}</p>
            </div>
        </div>
    `;
    }

    getPlaceholderImage() {
        return 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'400\' height=\'500\' viewBox=\'0 0 400 500\'%3E%3Crect width=\'400\' height=\'500\' fill=\'%23f0f0f0\'/%3E%3Ctext x=\'50\' y=\'250\' font-family=\'Arial\' font-size=\'20\' fill=\'%23999\'%3ENo Preview%3C/text%3E%3C/svg%3E';
    }
}

// Make functions available globally
window.gallery = new TemplateGallery();
window.closeTemplateModal = () => {
    document.getElementById('template-detail-modal').classList.remove('active');
};
window.closeImportModal = () => {
    document.getElementById('import-modal').classList.remove('active');
};
window.importTemplate = () => gallery.importTemplate();
window.useTemplate = () => gallery.useTemplate();
window.previewTemplate = () => gallery.previewTemplate();
