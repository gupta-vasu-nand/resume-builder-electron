const express = require('express');
const router = express.Router();
const upload = require('../config/multer');
const uploadController = require('../controllers/uploadController');

// Profile image upload
router.post('/profile',
    upload.single('image'),
    uploadController.uploadProfile,
    upload.handleError
);

// Project image upload
router.post('/project',
    upload.single('image'),
    uploadController.uploadProject,
    upload.handleError
);

// Certificate upload
router.post('/certificate',
    upload.single('image'),
    uploadController.uploadCertificate,
    upload.handleError
);

// Publication upload
router.post('/publication',
    upload.single('image'),
    uploadController.uploadPublication,
    upload.handleError
);

// Portfolio upload
router.post('/portfolio',
    upload.single('image'),
    uploadController.uploadPortfolio,
    upload.handleError
);

// Delete file
router.delete('/file', uploadController.deleteFile);

module.exports = router;