const { body, param } = require('express-validator');

exports.slugParam = [
  param('slug').optional().matches(/^[a-z0-9-]+$/).withMessage('slug must contain lowercase letters, numbers, and hyphens'),
];

exports.pageRules = [
  body('title').trim().notEmpty().withMessage('title is required').isLength({ max: 255 }),
  body('slug').optional().matches(/^[a-z0-9-]+$/).withMessage('slug must contain lowercase letters, numbers, and hyphens'),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  body('hero').optional().isObject(),
  body('sections').optional().isArray(),
];
