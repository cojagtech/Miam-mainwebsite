const express = require('express');
const pageController = require('../controllers/pageController');
const homepageController = require('../controllers/homepageSectionsController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const {
  pageRules,
  homepageHeroRules,
  homepageSectionRules,
} = require('../validators/pageValidators');

const router = express.Router();
const canEdit = [protect, requireRole('admin', 'editor')];

// ── Homepage — 7 independent MongoDB collections ─────────────────────────
// Each section reads/writes its own collection only. Saving one section
// never touches any other section's data.

router.get('/homepage', homepageController.getHomepage);

router.get('/homepage/hero', homepageController.hero.get);
router.patch('/homepage/hero', canEdit, homepageHeroRules, validate, homepageController.hero.upsert);

router.get('/homepage/values', homepageController.values.get);
router.patch('/homepage/values', canEdit, homepageSectionRules, validate, homepageController.values.upsert);

router.get('/homepage/programs', homepageController.programs.get);
router.patch('/homepage/programs', canEdit, homepageSectionRules, validate, homepageController.programs.upsert);

router.get('/homepage/impact', homepageController.impact.get);
router.patch('/homepage/impact', canEdit, homepageSectionRules, validate, homepageController.impact.upsert);

router.get('/homepage/stories', homepageController.stories.get);
router.patch('/homepage/stories', canEdit, homepageSectionRules, validate, homepageController.stories.upsert);

router.get('/homepage/partners', homepageController.partners.get);
router.patch('/homepage/partners', canEdit, homepageSectionRules, validate, homepageController.partners.upsert);

router.get('/homepage/cta', homepageController.cta.get);
router.patch('/homepage/cta', canEdit, homepageSectionRules, validate, homepageController.cta.upsert);

// ── About — generic ContentPage-based page (unchanged) ───────────────────

router.get('/about', pageController.getAbout);
router.put('/about', canEdit, pageRules, validate, pageController.upsertAbout);

module.exports = router;
