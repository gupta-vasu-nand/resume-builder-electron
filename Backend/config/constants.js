module.exports = {
    // Document types
    DOCUMENT_TYPES: {
        RESUME: 'resume',
        CV: 'cv',
        PORTFOLIO: 'portfolio'
    },

    // Section types
    SECTIONS: {
        PERSONAL: 'personalInfo',
        EDUCATION: 'education',
        EXPERIENCE: 'experience',
        SKILLS: 'skills',
        PROJECTS: 'projects',
        CERTIFICATIONS: 'certifications',
        PUBLICATIONS: 'publications',
        LANGUAGES: 'languages',
        SOCIAL: 'social',
        PORTFOLIO: 'portfolioGallery'
    },

    // Upload limits
    UPLOAD: {
        MAX_SIZE: parseInt(process.env.MAX_FILE_SIZE) || 5242880,
        ALLOWED_TYPES: (process.env.ALLOWED_IMAGE_TYPES || 'image/jpeg,image/png,image/webp').split(','),
        PATHS: {
            PROFILE: 'profiles',
            PROJECT: 'projects',
            CERTIFICATE: 'certifications',
            PUBLICATION: 'publications',
            PORTFOLIO: 'portfolio'
        }
    },

    // Export formats
    EXPORT_FORMATS: {
        PDF: 'pdf',
        DOCX: 'docx'
    },

    // HTTP Status codes
    HTTP_STATUS: {
        OK: 200,
        CREATED: 201,
        BAD_REQUEST: 400,
        UNAUTHORIZED: 401,
        FORBIDDEN: 403,
        NOT_FOUND: 404,
        CONFLICT: 409,
        INTERNAL_SERVER: 500
    },

    // Log levels
    LOG_LEVELS: {
        ERROR: 'error',
        WARN: 'warn',
        INFO: 'info',
        DEBUG: 'debug'
    }
};