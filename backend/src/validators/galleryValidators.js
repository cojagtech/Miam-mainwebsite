const { body, query } = require('express-validator');

exports.galleryQueryRules = [
  query('status').optional().isIn(['draft', 'published', 'archived']),
  query('category').optional().isIn(['homepage', 'environment', 'women-empowerment', 'education-youth', 'community', 'events', 'team', 'other']),
  query('isFeatured').optional().isBoolean().toBoolean(),
];

exports.galleryRules = [
  body('imageUrl').trim().notEmpty().withMessage('imageUrl is required'),
  body('title').optional().trim().isLength({ max: 220 }),
  body('altText').optional().trim().isLength({ max: 255 }),
  body('category').optional().isIn(['homepage', 'environment', 'women-empowerment', 'education-youth', 'community', 'events', 'team', 'other']),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  body('isFeatured').optional().isBoolean(),
  body('isWide').optional().isBoolean(),
  body('order').optional().isInt(),
];
