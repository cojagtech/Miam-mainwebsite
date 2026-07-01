const { body, query } = require('express-validator');

exports.testimonialQueryRules = [
  query('status').optional().isIn(['draft', 'published', 'archived']),
  query('category').optional().isIn(['homepage', 'women-empowerment', 'education-youth', 'environment', 'community', 'other']),
  query('isFeatured').optional().isBoolean().toBoolean(),
];

exports.testimonialRules = [
  body('name').trim().notEmpty().withMessage('name is required').isLength({ max: 180 }),
  body('slug').matches(/^[a-z0-9-]+$/).withMessage('slug must contain lowercase letters, numbers, and hyphens'),
  body('quote').trim().notEmpty().withMessage('quote is required').isLength({ max: 4000 }),
  body('title').optional({ checkFalsy: true }).trim().isLength({ max: 220 }),
  body('roleLabel').optional({ checkFalsy: true }).trim().isLength({ max: 220 }),
  body('imageUrl').optional({ checkFalsy: true }).isString().trim(),
  body('videoUrl').optional({ checkFalsy: true }).isString().trim(),
  body('category').optional().isIn(['homepage', 'women-empowerment', 'education-youth', 'environment', 'community', 'other']),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  body('isFeatured').optional().isBoolean(),
  body('order').optional().isInt(),
];
