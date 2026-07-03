const express = require('express');
const authRoutes = require('./authRoutes');
const pageRoutes = require('./pageRoutes');
const programRoutes = require('./programRoutes');
const galleryRoutes = require('./galleryRoutes');
const teamRoutes = require('./teamRoutes');
const eventRoutes = require('./eventRoutes');
const settingsRoutes = require('./settingsRoutes');
const contactRoutes = require('./contactRoutes');
const uploadRoutes = require('./uploadRoutes');
const partnerRoutes = require('./partnerRoutes');
const testimonialRoutes = require('./testimonialRoutes');

const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'MIAM API',
    version: '1.0.0',
  });
});

router.use('/auth', authRoutes);
router.use('/', pageRoutes);
router.use('/programs', programRoutes);
router.use('/gallery', galleryRoutes);
router.use('/team', teamRoutes);
router.use('/events', eventRoutes);
router.use('/settings', settingsRoutes);
router.use('/contact', contactRoutes);
router.use('/upload', uploadRoutes);
router.use('/partners', partnerRoutes);
router.use('/testimonials', testimonialRoutes);

module.exports = router;
