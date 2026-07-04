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

// ── Homepage section save rules ──────────────────────────────────────────
// Body IS the section document directly — each section is its own
// collection now, so there is no wrapping object and no `key`/array index.

exports.homepageHeroRules = [
  body('kicker').optional({ nullable: true }).isString(),
  body('sanskritValues').optional().isArray(),
  body('title').optional({ nullable: true }).isString(),
  body('subtitle').optional({ nullable: true }).isString(),
  body('body').optional({ nullable: true }).isString(),
  body('media').optional().isObject(),
  body('video').optional().isObject(),
  body('badges').optional().isArray(),
  body('primaryCta').optional().isObject(),
  body('secondaryCta').optional().isObject(),
  body('isVisible').optional().isBoolean(),
];

exports.homepageSectionRules = [
  body('eyebrow').optional({ nullable: true }).isString(),
  body('heading').optional({ nullable: true }).isString(),
  body('body').optional({ nullable: true }).isString(),
  body('blocks').optional().isArray(),
  body('link').optional().isObject(),
  body('primaryCta').optional().isObject(),
  body('secondaryCta').optional().isObject(),
  body('isVisible').optional().isBoolean(),
];
