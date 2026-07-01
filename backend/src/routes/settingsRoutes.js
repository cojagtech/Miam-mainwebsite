const express = require('express');
const controller = require('../controllers/settingsController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const { settingKeyParam, settingRules } = require('../validators/settingsValidators');

const router = express.Router();
const canEdit = [protect, requireRole('admin', 'editor')];

router.get('/public', controller.listPublic);
router.get('/', protect, requireRole('admin', 'editor', 'viewer'), controller.list);
router.put('/:key', canEdit, settingKeyParam, settingRules, validate, controller.upsert);
router.delete('/:key', canEdit, settingKeyParam, validate, controller.remove);

module.exports = router;
