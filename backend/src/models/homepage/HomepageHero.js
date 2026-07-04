const mongoose = require('mongoose');
const { linkSchema, mediaRefSchema, badgeSchema } = require('./homepageShared');

// homepage_hero — one singleton document. Editing the hero never touches
// any of the other 6 homepage collections.
const heroSectionSchema = new mongoose.Schema({
  kicker: String,             // e.g. "80G · 12A · NITI Aayog Registered NGO"
  sanskritValues: [String],   // e.g. ["मानवता", "संस्कृति", "संस्कार"]
  title: String,              // headline
  subtitle: String,
  body: String,               // description paragraph
  media: mediaRefSchema,      // poster image
  video: mediaRefSchema,      // background video URL
  badges: [badgeSchema],      // trust badges row
  primaryCta: linkSchema,
  secondaryCta: linkSchema,
  isVisible: {
    type: Boolean,
    default: true,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
  collection: 'homepage_hero',
});

module.exports = mongoose.model('HomepageHero', heroSectionSchema);
