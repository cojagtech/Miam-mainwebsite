const express = require('express');
const controller = require('../controllers/contactController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const { mongoIdParam, paginationRules } = require('../validators/commonValidators');
const { contactRules, contactQueryRules, contactUpdateRules } = require('../validators/contactValidators');

const router = express.Router();
const canRead = [protect, requireRole('admin', 'editor', 'viewer')];
const canEdit = [protect, requireRole('admin', 'editor')];

router.post('/', contactRules, validate, controller.create);
router.get('/', canRead, paginationRules, contactQueryRules, validate, controller.list);
router.get('/:id', canRead, mongoIdParam(), validate, controller.get);
router.patch('/:id', canEdit, mongoIdParam(), contactUpdateRules, validate, controller.update);
router.delete('/:id', canEdit, mongoIdParam(), validate, controller.remove);

module.exports = router;
