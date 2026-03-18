import { EventBus } from '../core/eventBus.js';

export const SkillsModule = {
    data: [],
    
    init(data) {
        this.data = data.skills || [];
        this.render();
    },
    
    render() {
        const html = `
            <div class="editor-section">
                <div class="editor-header">
                    <h2>Skills</h2>
                    <button class="add-btn" onclick="SkillsModule.addCategory()">
                        <i data-lucide="plus"></i>
                        Add Category
                    </button>
                </div>
                
                <div class="array-items" id="skills-items">
                    ${this.renderCategories()}
                </div>
            </div>
        `;
        
        document.getElementById('section-editor').innerHTML = html;
        lucide.createIcons();
    },
    
    renderCategories() {
        if (this.data.length === 0) {
            return `
                <div class="empty-state">
                    <p>No skills added yet. Click "Add Category" to organize your skills.</p>
                </div>
            `;
        }
        
        return this.data.map((category, catIndex) => `
            <div class="array-item" data-category-index="${catIndex}">
                <div class="array-item-header">
                    <h4>${category.category || 'Uncategorized'}</h4>
                    <div class="item-actions">
                        <button class="delete" onclick="SkillsModule.deleteCategory(${catIndex})">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Category Name</label>
                    <input type="text" value="${category.category || ''}" 
                           onchange="SkillsModule.updateCategory(${catIndex}, this.value)">
                </div>
                
                <div class="form-group">
                    <label>Skills</label>
                    <div class="skills-container" id="skills-container-${catIndex}">
                        ${this.renderSkills(category.items || [], catIndex)}
                        <input type="text" class="skill-input" 
                               placeholder="Type skill and press Enter" 
                               onkeypress="SkillsModule.handleSkillInput(event, ${catIndex})">
                    </div>
                </div>
            </div>
        `).join('');
    },
    
    renderSkills(skills, catIndex) {
        return skills.map((skill, skillIndex) => `
            <span class="skill-tag">
                ${skill}
                <button onclick="SkillsModule.removeSkill(${catIndex}, ${skillIndex})">
                    <i data-lucide="x"></i>
                </button>
            </span>
        `).join('');
    },
    
    addCategory() {
        this.data.push({
            category: '',
            items: []
        });
        
        this.render();
        this.saveData();
    },
    
    deleteCategory(catIndex) {
        if (confirm('Are you sure you want to delete this category?')) {
            this.data.splice(catIndex, 1);
            this.render();
            this.saveData();
        }
    },
    
    updateCategory(catIndex, value) {
        this.data[catIndex].category = value;
        this.saveData();
    },
    
    handleSkillInput(event, catIndex) {
        if (event.key === 'Enter' && event.target.value.trim()) {
            const skill = event.target.value.trim();
            
            if (!this.data[catIndex].items) {
                this.data[catIndex].items = [];
            }
            
            this.data[catIndex].items.push(skill);
            event.target.value = '';
            
            this.render();
            this.saveData();
        }
    },
    
    removeSkill(catIndex, skillIndex) {
        this.data[catIndex].items.splice(skillIndex, 1);
        this.render();
        this.saveData();
    },
    
    saveData() {
        EventBus.emit('skills-updated', this.data);
    },
    
    getData() {
        return this.data;
    }
};