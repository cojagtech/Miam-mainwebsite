const mongoose = require('mongoose');
const { blockSchema, linkSchema } = require('./homepageShared');

// homepage_cta — one singleton document holding the final donate/partner
// call-to-action band and its trust badges.
const ctaSectionSchema = new mongoose.Schema({
  eyebrow: String,
  heading: String,
  body: String,
  primaryCta: linkSchema,   // "Donate Now"
  secondaryCta: linkSchema, // "Partner With Us"
  blocks: [blockSchema],    // trust badges (80G, 12A, NITI Aayog, Secure)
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
  collection: 'homepage_cta',
});

module.exports = mongoose.model('HomepageCta', ctaSectionSchema);
