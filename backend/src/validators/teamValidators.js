const { body, query } = require('express-validator');

exports.teamQueryRules = [
  query('status').optional().isIn(['draft', 'published', 'archived']),
  query('group').optional().isIn(['board', 'founder', 'core-team', 'field-team', 'advisory-team', 'volunteer', 'other']),
];

exports.teamRules = [
  body('name').trim().notEmpty().withMessage('name is required').isLength({ max: 180 }),
  body('roleTitle').optional().trim().isLength({ max: 220 }),
  body('group').optional().isIn(['board', 'founder', 'core-team', 'field-team', 'advisory-team', 'volunteer', 'other']),
  body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail(),
  body('linkedinUrl').optional({ checkFalsy: true }).isURL(),
  body('status').optional().isIn(['draft', 'published', 'archived']),
  body('isFeatured').optional().isBoolean(),
  body('order').optional().isInt(),
];
