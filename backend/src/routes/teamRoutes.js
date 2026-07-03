const express = require('express');
const controller = require('../controllers/teamController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const { mongoIdParam, paginationRules } = require('../validators/commonValidators');
const { teamRules, teamQueryRules } = require('../validators/teamValidators');

const router = express.Router();
const canEdit = [protect, requireRole('admin', 'editor')];

router.get('/', paginationRules, teamQueryRules, validate, controller.list);
router.get('/:id', mongoIdParam(), validate, controller.get);
router.post('/', canEdit, teamRules, validate, controller.create);
router.put('/:id', canEdit, mongoIdParam(), teamRules, validate, controller.update);
router.delete('/:id', canEdit, mongoIdParam(), validate, controller.remove);

module.exports = router;
