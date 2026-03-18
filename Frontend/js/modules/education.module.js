import { EventBus } from '../core/eventBus.js';

export const EducationModule = {
    data: [],
    
    init(data) {
        this.data = data.education || [];
        this.render();
    },
    
    render() {
        const html = `
            <div class="editor-section">
                <div class="editor-header">
                    <h2>Education</h2>
                    <button class="add-btn" onclick="EducationModule.addItem()">
                        <i data-lucide="plus"></i>
                        Add Education
                    </button>
                </div>
                
                <div class="array-items" id="education-items">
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
                    <p>No education added yet. Click "Add Education" to get started.</p>
                </div>
            `;
        }
        
        return this.data.map((item, index) => `
            <div class="array-item" data-index="${index}">
                <div class="array-item-header">
                    <h4>${item.institution || 'New Education'}</h4>
                    <div class="item-actions">
                        <button class="edit" onclick="EducationModule.editItem(${index})">
                            <i data-lucide="edit-2"></i>
                        </button>
                        <button class="delete" onclick="EducationModule.deleteItem(${index})">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>
                
                <div class="form-grid">
                    <div class="form-group">
                        <label>Institution</label>
                        <input type="text" value="${item.institution || ''}" 
                               onchange="EducationModule.updateItem(${index}, 'institution', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Degree</label>
                        <input type="text" value="${item.degree || ''}" 
                               onchange="EducationModule.updateItem(${index}, 'degree', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Field of Study</label>
                        <input type="text" value="${item.fieldOfStudy || ''}" 
                               onchange="EducationModule.updateItem(${index}, 'fieldOfStudy', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Location</label>
                        <input type="text" value="${item.location || ''}" 
                               onchange="EducationModule.updateItem(${index}, 'location', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>Start Date</label>
                        <input type="month" value="${item.startDate ? item.startDate.substring(0, 7) : ''}" 
                               onchange="EducationModule.updateItem(${index}, 'startDate', this.value)">
                    </div>
                    
                    <div class="form-group">
                        <label>End Date</label>
                        <input type="month" value="${item.endDate ? item.endDate.substring(0, 7) : ''}" 
                               ${item.current ? 'disabled' : ''}
                               onchange="EducationModule.updateItem(${index}, 'endDate', this.value)">
                    </div>
                    
                    <div class="form-group" style="grid-column: span 2;">
                        <label>
                            <input type="checkbox" ${item.current ? 'checked' : ''} 
                                   onchange="EducationModule.toggleCurrent(${index}, this.checked)">
                            I am currently studying here
                        </label>
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Description</label>
                        <textarea rows="3" 
                                  onchange="EducationModule.updateItem(${index}, 'description', this.value)">${item.description || ''}</textarea>
                    </div>
                    
                    <div class="form-group full-width">
                        <label>Grade/GPA</label>
                        <input type="text" value="${item.grade || ''}" 
                               onchange="EducationModule.updateItem(${index}, 'grade', this.value)">
                    </div>
                </div>
            </div>
        `).join('');
    },
    
    addItem() {
        this.data.push({
            institution: '',
            degree: '',
            fieldOfStudy: '',
            location: '',
            startDate: null,
            endDate: null,
            current: false,
            description: '',
            grade: ''
        });
        
        this.render();
        this.saveData();
    },
    
    editItem(index) {
        // Could implement modal editing if needed
        console.log('Edit item:', index);
    },
    
    deleteItem(index) {
        if (confirm('Are you sure you want to delete this education entry?')) {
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
    
    saveData() {
        EventBus.emit('education-updated', this.data);
    },
    
    getData() {
        return this.data;
    }
};