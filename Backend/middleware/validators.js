const { body, param, query, validationResult } = require('express-validator');
const { HTTP_STATUS } = require('../config/constants');

// Validation middleware
const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            errors: errors.array()
        });
    }
    next();
};

// Resume validators
const resumeValidators = {
    create: [
        body('resumeName').optional().isString().trim().isLength({ max: 100 }),
        body('documentType').optional().isIn(['resume', 'cv', 'portfolio']),
        body('personalInfo.email').optional().isEmail().normalizeEmail(),
        body('personalInfo.phone').optional().isMobilePhone(),
        validate
    ],

    update: [
        param('id').isMongoId(),
        body('resumeName').optional().isString().trim().isLength({ max: 100 }),
        validate
    ],

    getById: [
        param('id').isMongoId(),
        validate
    ],

    delete: [
        param('id').isMongoId(),
        validate
    ]
};

// Upload validators
const uploadValidators = {
    image: [
        body('type').optional().isIn(['profile', 'project', 'certificate', 'publication', 'portfolio']),
        validate
    ]
};

// Template validators
const templateValidators = {
    get: [
        param('name').isString().trim().isLength({ min: 1 }),
        query('category').optional().isIn(['resume', 'cv', 'portfolio']),
        validate
    ],

    render: [
        param('name').isString().trim().isLength({ min: 1 }),
        body('data').optional().isObject(),
        validate
    ],

    save: [
        body('name').isString().trim().isLength({ min: 1, max: 50 }),
        body('category').isIn(['resume', 'cv', 'portfolio']),
        body('content').isString().isLength({ min: 10 }),
        validate
    ]
};

// Export validators
const exportValidators = {
    pdf: [
        param('id').isMongoId(),
        query('template').optional().isString(),
        validate
    ],

    download: [
        param('type').isIn(['pdf', 'docx']),
        param('filename').isString().trim(),
        validate
    ]
};

module.exports = {
    validate,
    resumeValidators,
    uploadValidators,
    templateValidators,
    exportValidators
};