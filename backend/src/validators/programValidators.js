const { body, query } = require('express-validator');

exports.programQueryRules = [
  query('status').optional().isIn(['draft', 'published', 'archived']),
  query('category').optional().isIn(['environment', 'women-empowerment', 'education-youth', 'community', 'human-animal-coexistence', 'other']),
];

exports.programRules = [
  body('slug').matches(/^[a-z0-9-]+$/).withMessage('slug must contain lowercase letters, numbers, and hyphens'),
  body('name').trim().notEmpty().withMessage('name is required').isLength({ max: 220 }),
  body('category').isIn(['environment', 'women-empowerment', 'education-youth', 'community', 'human-animal-coexistence', 'other']),
  body('coverImage.url').optional({ checkFalsy: true }).isString().trim(),
  body('coverImage.alt').optional({ checkFalsy: true }).isString().trim(),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  body('order').optional().isInt(),
  body('metrics').optional().isArray(),
];
