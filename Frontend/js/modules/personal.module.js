import { ApiClient } from '../core/apiClient.js';
import { EventBus } from '../core/eventBus.js';
import { uploadManager } from '../uploads/uploadManager.js';

export const PersonalModule = {
    data: {},

    init(data) {
        this.data = data.personalInfo || {};
        this.render();
        this.attachEvents();
    },

    render() {
        const html = `
            <div class="editor-section">
                <div class="editor-header">
                    <h2>Personal Information</h2>
                </div>
                
                <div class="form-grid">
                    <div class="form-group">
                        <label for="first-name">First Name *</label>
                        <input type="text" id="first-name" value="${this.data.firstName || ''}" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="last-name">Last Name *</label>
                        <input type="text" id="last-name" value="${this.data.lastName || ''}" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="email">Email *</label>
                        <input type="email" id="email" value="${this.data.email || ''}" required>
                    </div>
                    
                    <div class="form-group">
                        <label for="phone">Phone</label>
                        <input type="tel" id="phone" value="${this.data.phone || ''}">
                    </div>
                    
                    <div class="form-group full-width">
                        <label for="title">Professional Title</label>
                        <input type="text" id="title" value="${this.data.title || ''}" 
                               placeholder="e.g., Senior Software Engineer">
                    </div>
                    
                    <div class="form-group full-width">
                        <label for="summary">Professional Summary</label>
                        <textarea id="summary" rows="5" 
                                  placeholder="Write a brief summary of your professional background...">${this.data.summary || ''}</textarea>
                    </div>
                    
                    <div class="form-group">
                        <label for="city">City</label>
                        <input type="text" id="city" value="${this.data.city || ''}">
                    </div>
                    
                    <div class="form-group">
                        <label for="country">Country</label>
                        <input type="text" id="country" value="${this.data.country || ''}">
                    </div>
                    
                    <div class="form-group full-width">
                        <label for="address">Address</label>
                        <input type="text" id="address" value="${this.data.address || ''}">
                    </div>
                    
                    <div class="form-group">
                        <label for="dateOfBirth">Date of Birth</label>
                        <input type="date" id="dateOfBirth" value="${this.data.dateOfBirth ? this.data.dateOfBirth.split('T')[0] : ''}">
                    </div>
                    
                    <div class="form-group">
                        <label for="nationality">Nationality</label>
                        <input type="text" id="nationality" value="${this.data.nationality || ''}">
                    </div>
                </div>
                
                <div class="form-group full-width">
                    <label>Profile Photo</label>
                    <div class="image-upload-container">
                        ${this.renderImageUpload()}
                    </div>
                </div>
            </div>
        `;

        document.getElementById('section-editor').innerHTML = html;
        this.initImageUpload();
    },

    renderImageUpload() {
        if (this.data.profileImage) {
            return `
                <div class="image-preview">
                    <img src="${this.data.profileImage}" alt="Profile">
                    <button class="remove-image" onclick="PersonalModule.removeImage()">
                        <i data-lucide="x"></i>
                    </button>
                </div>
            `;
        }

        return `
            <div class="image-upload" onclick="document.getElementById('profile-upload').click()">
                <i data-lucide="upload"></i>
                <p>Click to upload profile photo</p>
                <small>PNG, JPG or WebP (max. 5MB)</small>
                <input type="file" id="profile-upload" accept="image/*" style="display: none">
            </div>
        `;
    },

    initImageUpload() {
        const uploader = document.getElementById('profile-upload');
        if (uploader) {
            uploader.addEventListener('change', this.handleImageUpload.bind(this));
        }
    },

    async handleImageUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        try {
            const result = await uploadManager.uploadProfile(file, (progress) => {
                console.log('Upload progress:', progress);
            });

            this.data.profileImage = result.url;
            this.render();
            this.saveData();

        } catch (error) {
            console.error('Upload failed:', error);
            alert('Failed to upload image');
        }
    },

    async removeImage() {
        if (this.data.profileImage) {
            try {
                await ApiClient.delete('/api/upload/file', {
                    data: { filepath: this.data.profileImage }
                });
            } catch (error) {
                console.error('Failed to delete image:', error);
            }
        }

        this.data.profileImage = null;
        this.render();
        this.saveData();
    },

    attachEvents() {
        const inputs = document.querySelectorAll('#section-editor input, #section-editor textarea');
        inputs.forEach(input => {
            input.addEventListener('input', this.debounce(this.saveData.bind(this), 500));
        });
    },

    saveData() {
        const formData = {
            firstName: document.getElementById('first-name')?.value || '',
            lastName: document.getElementById('last-name')?.value || '',
            email: document.getElementById('email')?.value || '',
            phone: document.getElementById('phone')?.value || '',
            title: document.getElementById('title')?.value || '',
            summary: document.getElementById('summary')?.value || '',
            city: document.getElementById('city')?.value || '',
            country: document.getElementById('country')?.value || '',
            address: document.getElementById('address')?.value || '',
            dateOfBirth: document.getElementById('dateOfBirth')?.value || null,
            nationality: document.getElementById('nationality')?.value || '',
            profileImage: this.data.profileImage
        };

        this.data = formData;
        EventBus.emit('personal-info-updated', formData);
    },

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    validate() {
        const errors = [];

        if (!this.data.firstName) errors.push('First name is required');
        if (!this.data.lastName) errors.push('Last name is required');
        if (!this.data.email) errors.push('Email is required');

        if (this.data.email && !this.isValidEmail(this.data.email)) {
            errors.push('Invalid email format');
        }

        return errors;
    },

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },

    getData() {
        return this.data;
    }
};