const { body, param } = require('express-validator');

exports.settingKeyParam = [
  param('key').matches(/^[a-z0-9_.-]+$/).withMessage('key can only contain lowercase letters, numbers, dots, underscores, and hyphens'),
];

exports.settingRules = [
  body('value').exists().withMessage('value is required'),
  body('description').optional().trim().isLength({ max: 1000 }),
  body('isPublic').optional().isBoolean(),
];
