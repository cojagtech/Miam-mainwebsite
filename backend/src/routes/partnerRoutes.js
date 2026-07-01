const express = require('express');
const controller = require('../controllers/partnerController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const { mongoIdParam, paginationRules } = require('../validators/commonValidators');
const { partnerRules, partnerQueryRules } = require('../validators/partnerValidators');

const router = express.Router();
const canEdit = [protect, requireRole('admin', 'editor')];

router.get('/', paginationRules, partnerQueryRules, validate, controller.list);
router.get('/:id', mongoIdParam(), validate, controller.get);
router.post('/', canEdit, partnerRules, validate, controller.create);
router.put('/:id', canEdit, mongoIdParam(), partnerRules, validate, controller.update);
router.delete('/:id', canEdit, mongoIdParam(), validate, controller.remove);

module.exports = router;
