const express = require('express');
const router = express.Router();
const exportController = require('../controllers/exportController');

// Routes
router.get('/pdf/:id', exportController.exportToPDF);
router.get('/docx/:id', exportController.exportToDOCX);
router.get('/preview/:id', exportController.previewResume);
router.get('/files', exportController.getExports);
router.get('/download/:type/:filename', exportController.downloadExport);
router.delete('/:type/:filename', exportController.deleteExport);

module.exports = router;