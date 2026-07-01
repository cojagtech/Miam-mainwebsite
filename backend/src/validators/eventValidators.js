const { body, query } = require('express-validator');

exports.eventQueryRules = [
  query('status').optional().isIn(['draft', 'published', 'archived']),
  query('category').optional().isIn(['plantation', 'training', 'awareness', 'award', 'community', 'education', 'other']),
];

exports.eventRules = [
  body('title').trim().notEmpty().withMessage('title is required').isLength({ max: 255 }),
  body('slug').matches(/^[a-z0-9-]+$/).withMessage('slug must contain lowercase letters, numbers, and hyphens'),
  body('eventDate').isISO8601().withMessage('eventDate must be a valid ISO date'),
  body('endDate').optional({ checkFalsy: true }).isISO8601(),
  body('category').optional().isIn(['plantation', 'training', 'awareness', 'award', 'community', 'education', 'other']),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  body('isFeatured').optional().isBoolean(),
];
