const express = require('express');
const upload = require('../middleware/upload');
const controller = require('../controllers/uploadController');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

router.post('/', protect, requireRole('admin', 'editor'), upload.single('file'), controller.uploadSingle);

module.exports = router;
