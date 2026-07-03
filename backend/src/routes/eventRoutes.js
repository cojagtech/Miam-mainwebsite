const express = require('express');
const controller = require('../controllers/eventController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const { mongoIdParam, paginationRules } = require('../validators/commonValidators');
const { eventRules, eventQueryRules } = require('../validators/eventValidators');

const router = express.Router();
const canEdit = [protect, requireRole('admin', 'editor')];

router.get('/', paginationRules, eventQueryRules, validate, controller.list);
router.get('/:id', mongoIdParam(), validate, controller.get);
router.post('/', canEdit, eventRules, validate, controller.create);
router.put('/:id', canEdit, mongoIdParam(), eventRules, validate, controller.update);
router.delete('/:id', canEdit, mongoIdParam(), validate, controller.remove);

module.exports = router;
