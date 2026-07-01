const { body, query } = require('express-validator');

exports.contactQueryRules = [
  query('status').optional().isIn(['new', 'in-review', 'responded', 'closed', 'spam']),
  query('inquiryType').optional().isIn(['general', 'partnership', 'csr', 'volunteer', 'donation', 'program', 'newsletter']),
];

exports.contactRules = [
  body('inquiryType').optional().isIn(['general', 'partnership', 'csr', 'volunteer', 'donation', 'program', 'newsletter']),
  body('name').optional({ checkFalsy: true }).trim().isLength({ max: 180 }),
  body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail(),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
  body('organization').optional({ checkFalsy: true }).trim().isLength({ max: 220 }),
  body('subject').optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  body('message').trim().notEmpty().withMessage('message is required').isLength({ max: 5000 }),
  body('sourceUrl').optional({ checkFalsy: true }).isURL(),
];

exports.contactUpdateRules = [
  body('status').optional().isIn(['new', 'in-review', 'responded', 'closed', 'spam']),
  body('assignedTo').optional({ checkFalsy: true }).isMongoId(),
];
