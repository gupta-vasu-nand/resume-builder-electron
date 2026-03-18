import { EventBus } from '../core/eventBus.js';
import { uploadManager } from '../uploads/uploadManager.js';

export const ProjectsModule = {
    data: [],
    
    init(data) {
        this.data = data.projects || [];
        this.render();
    },
    
    render() {
        const html = `
            <div class="editor-section">
                <div class="editor-header">
                    <h2>Projects</h2>
                    <button class="add-btn" onclick="ProjectsModule.addItem()">
                        <i data-lucide="plus"></i>
                        Add Project
                    </button>
                </div>
                
                <div class="array-items" id="projects-items">
                    ${this.renderItems()}
                </div>
            </div>
        `;
        
        document.getElementById('section-editor').innerHTML = html;
        lucide.createIcons();
    },
    
    renderItems() {
        if (this.data.length === 0) {
            return `
                <div class="empty-state">
                    <p>No projects added yet. Click "Add Project" to showcase your work.</p>
                </div>
            `;
        }
        
        return this.data.map((item, index) => `
            <div class="array-item" data-index="${index}">
                <div class="array-item-header">
                    <h4>${item.name || 'New Project'}</h4>
                    <div class="item-actions">
                        <button class="delete" onclick="ProjectsModule.deleteItem(${index})">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>
                
                <div class="form-grid">
                    <div class="form-group">
                        <label>Project Name *</label>
                        <input type="text" value="${item.name || ''}" 
                               onchange="ProjectsModule.updateItem(${index}, 'name', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Role</label>
                        <input type="text" value="${item.role || ''}" 
                               onchange="ProjectsModule.updateItem(${index}, 'role', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Start Date</label>
                        <input type="month" value="${item.startDate ? item.startDate.substring(0, 7) : ''}" 
                               onchange="ProjectsModule.updateItem(${index}, 'startDate', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>End Date</label>
                        <input type="month" value="${item.endDate ? item.endDate.substring(0, 7) : ''}" 
                               ${item.current ? 'disabled' : ''}
                               onchange="ProjectsModule.updateItem(${index}, 'endDate', this.value)">
                    </div>
                    
                    <div class="form-group" style="grid-column: span 2;">
                        <label>
                            <input type="checkbox" ${item.current ? 'checked' : ''} 
                                   onchange="ProjectsModule.toggleCurrent(${index}, this.checked)">
                            This is an ongoing project
                        </label>
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Description</label>
                        <textarea rows="3" 
                                  onchange="ProjectsModule.updateItem(${index}, 'description', this.value)">${item.description || ''}</textarea>
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Technologies Used (comma separated)</label>
                        <input type="text" value="${(item.technologies || []).join(', ')}" 
                               onchange="ProjectsModule.updateTechnologies(${index}, this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Project URL</label>
                        <input type="url" value="${item.link || ''}" 
                               onchange="ProjectsModule.updateItem(${index}, 'link', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>GitHub URL</label>
                        <input type="url" value="${item.github || ''}" 
                               onchange="ProjectsModule.updateItem(${index}, 'github', this.value)">
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Project Images</label>
                        <div class="project-images">
                            ${this.renderImages(item.images || [], index)}
                            <div class="image-upload" onclick="document.getElementById('project-upload-${index}').click()">
                                <i data-lucide="plus"></i>
                                <span>Add Image</span>
                                <input type="file" id="project-upload-${index}" accept="image/*" 
                                       style="display: none" onchange="ProjectsModule.handleImageUpload(${index}, event)">
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Key Highlights (one per line)</label>
                        <textarea rows="4" 
                                  placeholder="List the key achievements and features..."
                                  onchange="ProjectsModule.updateHighlights(${index}, this.value)">${(item.highlights || []).join('\n')}</textarea>
                    </div>
                </div>
            </div>
        `).join('');
    },
    
    renderImages(images, projectIndex) {
        if (!images || images.length === 0) return '';
        
        return images.map((image, imgIndex) => `
            <div class="image-preview">
                <img src="${image}" alt="Project image">
                <button class="remove-image" onclick="ProjectsModule.removeImage(${projectIndex}, ${imgIndex})">
                    <i data-lucide="x"></i>
                </button>
            </div>
        `).join('');
    },
    
    addItem() {
        this.data.push({
            name: '',
            role: '',
            description: '',
            startDate: null,
            endDate: null,
            current: false,
            technologies: [],
            link: '',
            github: '',
            images: [],
            highlights: []
        });
        
        this.render();
        this.saveData();
    },
    
    deleteItem(index) {
        if (confirm('Are you sure you want to delete this project?')) {
            this.data.splice(index, 1);
            this.render();
            this.saveData();
        }
    },
    
    updateItem(index, field, value) {
        this.data[index][field] = value;
        this.saveData();
    },
    
    toggleCurrent(index, isCurrent) {
        this.data[index].current = isCurrent;
        if (isCurrent) {
            this.data[index].endDate = null;
        }
        this.render();
        this.saveData();
    },
    
    updateTechnologies(index, value) {
        this.data[index].technologies = value.split(',').map(t => t.trim()).filter(t => t);
        this.saveData();
    },
    
    updateHighlights(index, value) {
        this.data[index].highlights = value.split('\n').filter(line => line.trim());
        this.saveData();
    },
    
    async handleImageUpload(index, event) {
        const file = event.target.files[0];
        if (!file) return;
        
        try {
            const result = await uploadManager.uploadProject(file);
            
            if (!this.data[index].images) {
                this.data[index].images = [];
            }
            
            this.data[index].images.push(result.url);
            this.render();
            this.saveData();
            
        } catch (error) {
            console.error('Upload failed:', error);
            alert('Failed to upload image');
        }
    },
    
    removeImage(projectIndex, imageIndex) {
        this.data[projectIndex].images.splice(imageIndex, 1);
        this.render();
        this.saveData();
    },
    
    saveData() {
        EventBus.emit('projects-updated', this.data);
    },
    
    getData() {
        return this.data;
    }
};