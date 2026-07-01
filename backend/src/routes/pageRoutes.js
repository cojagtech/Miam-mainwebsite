const express = require('express');
const pageController = require('../controllers/pageController');
const validate = require('../middleware/validate');
const { protect, requireRole } = require('../middleware/auth');
const { pageRules, slugParam } = require('../validators/pageValidators');

const router = express.Router();
const canEdit = [protect, requireRole('admin', 'editor')];

router.get('/homepage', pageController.getHomepage);
router.put('/homepage', canEdit, pageRules, validate, pageController.upsertHomepage);

router.get('/about', pageController.getAbout);
router.put('/about', canEdit, pageRules, validate, pageController.upsertAbout);

router.get('/homepage/:slug', slugParam, validate, pageController.getHomepage);
router.put('/homepage/:slug', canEdit, slugParam, pageRules, validate, pageController.upsertHomepage);

router.get('/about/:slug', slugParam, validate, pageController.getAbout);
router.put('/about/:slug', canEdit, slugParam, pageRules, validate, pageController.upsertAbout);

module.exports = router;
