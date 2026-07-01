const express = require('express');
const controller = require('../controllers/programController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const { mongoIdParam, paginationRules } = require('../validators/commonValidators');
const { programRules, programQueryRules } = require('../validators/programValidators');

const router = express.Router();
const canEdit = [protect, requireRole('admin', 'editor')];

router.get('/', paginationRules, programQueryRules, validate, controller.list);
router.get('/:id', mongoIdParam(), validate, controller.get);
router.post('/', canEdit, programRules, validate, controller.create);
router.put('/:id', canEdit, mongoIdParam(), programRules, validate, controller.update);
router.delete('/:id', canEdit, mongoIdParam(), validate, controller.remove);

module.exports = router;
