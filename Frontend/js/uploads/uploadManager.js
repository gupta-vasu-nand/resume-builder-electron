import { ApiClient } from '../core/apiClient.js';

export const uploadManager = {
    async uploadProfile(file, onProgress) {
        return this.upload('/api/upload/profile', file, onProgress);
    },

    async uploadProject(file, onProgress) {
        return this.upload('/api/upload/project', file, onProgress);
    },

    async uploadCertificate(file, onProgress) {
        return this.upload('/api/upload/certificate', file, onProgress);
    },

    async uploadPublication(file, onProgress) {
        return this.upload('/api/upload/publication', file, onProgress);
    },

    async uploadPortfolio(file, onProgress) {
        return this.upload('/api/upload/portfolio', file, onProgress);
    },

    async upload(endpoint, file, onProgress) {
        const formData = new FormData();
        formData.append('image', file);

        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();

            xhr.upload.addEventListener('progress', (e) => {
                if (onProgress && e.lengthComputable) {
                    const percent = Math.round((e.loaded / e.total) * 100);
                    onProgress(percent);
                }
            });

            xhr.addEventListener('load', () => {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const response = JSON.parse(xhr.responseText);
                        resolve(response.data);
                    } catch (error) {
                        reject(new Error('Invalid response'));
                    }
                } else {
                    reject(new Error('Upload failed'));
                }
            });

            xhr.addEventListener('error', () => reject(new Error('Upload failed')));
            xhr.addEventListener('abort', () => reject(new Error('Upload aborted')));

            xhr.open('POST', `http://localhost:3000${endpoint}`);
            xhr.send(formData);
        });
    },

    validateFile(file, options = {}) {
        const {
            maxSize = 5 * 1024 * 1024, // 5MB
            allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
        } = options;

        if (file.size > maxSize) {
            throw new Error(`File too large. Maximum size is ${maxSize / 1024 / 1024}MB`);
        }

        if (!allowedTypes.includes(file.type)) {
            throw new Error(`File type not allowed. Allowed types: ${allowedTypes.join(', ')}`);
        }

        return true;
    },

    getFilePreview(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(e);
            reader.readAsDataURL(file);
        });
    },

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';

        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
};
