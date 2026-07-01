const { body } = require('express-validator');

exports.registerRules = [
  body('name').trim().notEmpty().withMessage('name is required').isLength({ max: 160 }),
  body('email').isEmail().withMessage('valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('password must be at least 8 characters'),
  body('role').optional().isIn(['admin', 'editor', 'viewer']),
];

exports.loginRules = [
  body('email').isEmail().withMessage('valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('password is required'),
];
