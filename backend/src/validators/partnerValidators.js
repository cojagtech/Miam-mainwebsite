const { body, query } = require('express-validator');

exports.partnerQueryRules = [
  query('status').optional().isIn(['draft', 'published', 'archived']),
  query('category').optional().isIn(['csr', 'ngo', 'government', 'knowledge', 'corporate', 'other']),
  query('isFeatured').optional().isBoolean().toBoolean(),
];

exports.partnerRules = [
  body('name').trim().notEmpty().withMessage('name is required').isLength({ max: 220 }),
  body('slug').matches(/^[a-z0-9-]+$/).withMessage('slug must contain lowercase letters, numbers, and hyphens'),
  body('category').optional().isIn(['csr', 'ngo', 'government', 'knowledge', 'corporate', 'other']),
  body('logoUrl').optional({ checkFalsy: true }).isString().trim(),
  body('websiteUrl').optional({ checkFalsy: true }).isURL(),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  body('isFeatured').optional().isBoolean(),
  body('order').optional().isInt(),
];
