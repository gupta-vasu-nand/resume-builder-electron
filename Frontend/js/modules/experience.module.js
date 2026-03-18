import { EventBus } from '../core/eventBus.js';

export const ExperienceModule = {
    data: [],
    
    init(data) {
        this.data = data.experience || [];
        this.render();
    },
    
    render() {
        const html = `
            <div class="editor-section">
                <div class="editor-header">
                    <h2>Work Experience</h2>
                    <button class="add-btn" onclick="ExperienceModule.addItem()">
                        <i data-lucide="plus"></i>
                        Add Experience
                    </button>
                </div>
                
                <div class="array-items" id="experience-items">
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
                    <p>No work experience added yet. Click "Add Experience" to get started.</p>
                </div>
            `;
        }
        
        return this.data.map((item, index) => `
            <div class="array-item" data-index="${index}">
                <div class="array-item-header">
                    <h4>${item.position || 'New Position'} at ${item.company || 'Company'}</h4>
                    <div class="item-actions">
                        <button class="edit" onclick="ExperienceModule.editItem(${index})">
                            <i data-lucide="edit-2"></i>
                        </button>
                        <button class="delete" onclick="ExperienceModule.deleteItem(${index})">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>
                
                <div class="form-grid">
                    <div class="form-group">
                        <label>Company *</label>
                        <input type="text" value="${item.company || ''}" 
                               onchange="ExperienceModule.updateItem(${index}, 'company', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Position *</label>
                        <input type="text" value="${item.position || ''}" 
                               onchange="ExperienceModule.updateItem(${index}, 'position', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Location</label>
                        <input type="text" value="${item.location || ''}" 
                               onchange="ExperienceModule.updateItem(${index}, 'location', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Start Date</label>
                        <input type="month" value="${item.startDate ? item.startDate.substring(0, 7) : ''}" 
                               onchange="ExperienceModule.updateItem(${index}, 'startDate', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>End Date</label>
                        <input type="month" value="${item.endDate ? item.endDate.substring(0, 7) : ''}" 
                               ${item.current ? 'disabled' : ''}
                               onchange="ExperienceModule.updateItem(${index}, 'endDate', this.value)">
                    </div>
                    
                    <div class="form-group" style="grid-column: span 2;">
                        <label>
                            <input type="checkbox" ${item.current ? 'checked' : ''} 
                                   onchange="ExperienceModule.toggleCurrent(${index}, this.checked)">
                            I currently work here
                        </label>
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Description</label>
                        <textarea rows="3" 
                                  onchange="ExperienceModule.updateItem(${index}, 'description', this.value)">${item.description || ''}</textarea>
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Achievements (one per line)</label>
                        <textarea rows="4" 
                                  placeholder="List your key achievements..."
                                  onchange="ExperienceModule.updateAchievements(${index}, this.value)">${(item.achievements || []).join('\n')}</textarea>
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Technologies Used (comma separated)</label>
                        <input type="text" value="${(item.technologies || []).join(', ')}" 
                               onchange="ExperienceModule.updateTechnologies(${index}, this.value)">
                    </div>
                </div>
            </div>
        `).join('');
    },
    
    addItem() {
        this.data.push({
            company: '',
            position: '',
            location: '',
            startDate: null,
            endDate: null,
            current: false,
            description: '',
            achievements: [],
            technologies: []
        });
        
        this.render();
        this.saveData();
    },
    
    deleteItem(index) {
        if (confirm('Are you sure you want to delete this experience entry?')) {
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
    
    updateAchievements(index, value) {
        this.data[index].achievements = value.split('\n').filter(line => line.trim());
        this.saveData();
    },
    
    updateTechnologies(index, value) {
        this.data[index].technologies = value.split(',').map(t => t.trim()).filter(t => t);
        this.saveData();
    },
    
    saveData() {
        EventBus.emit('experience-updated', this.data);
    },
    
    getData() {
        return this.data;
    }
};