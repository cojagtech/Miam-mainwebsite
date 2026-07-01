const express = require('express');
const controller = require('../controllers/testimonialController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const { mongoIdParam, paginationRules } = require('../validators/commonValidators');
const { testimonialRules, testimonialQueryRules } = require('../validators/testimonialValidators');

const router = express.Router();
const canEdit = [protect, requireRole('admin', 'editor')];

router.get('/', paginationRules, testimonialQueryRules, validate, controller.list);
router.get('/:id', mongoIdParam(), validate, controller.get);
router.post('/', canEdit, testimonialRules, validate, controller.create);
router.put('/:id', canEdit, mongoIdParam(), testimonialRules, validate, controller.update);
router.delete('/:id', canEdit, mongoIdParam(), validate, controller.remove);

module.exports = router;
