const express = require('express');
const router = express.Router();
const templateController = require('../controllers/templateController');

// Routes
router.get('/', templateController.getTemplates);
router.get('/:name', templateController.getTemplate);
router.post('/:name/render', templateController.renderTemplate);
router.post('/', templateController.saveTemplate);
router.delete('/:name', templateController.deleteTemplate);

module.exports = router;