const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const resumeController = require('../controllers/resumeController');

// Validation rules
const validateResume = [
    body('resumeName').optional().isString().trim(),
    body('documentType').optional().isIn(['resume', 'cv', 'portfolio']),
    body('personalInfo.firstName').optional().isString().trim(),
    body('personalInfo.lastName').optional().isString().trim(),
    body('personalInfo.email').optional().isEmail().normalizeEmail(),
    body('personalInfo.phone').optional().isString().trim(),
    body('education.*.institution').optional().isString().trim(),
    body('experience.*.company').optional().isString().trim(),
    body('skills.*.category').optional().isString().trim()
];

// Routes
router.get('/', resumeController.getAllResumes);
router.get('/:id', resumeController.getResume);
router.post('/', validateResume, resumeController.createResume);
router.put('/:id', validateResume, resumeController.updateResume);
router.delete('/:id', resumeController.deleteResume);
router.post('/:id/duplicate', resumeController.duplicateResume);

module.exports = router;