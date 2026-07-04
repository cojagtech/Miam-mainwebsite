const mongoose = require('mongoose');
const { blockSchema } = require('./homepageShared');

// homepage_impact — one singleton document holding the section intro and
// the impact stat counters.
const impactSectionSchema = new mongoose.Schema({
  eyebrow: String,
  heading: String,
  body: String,
  blocks: [blockSchema], // the stat cards (Trees Planted, Women Empowered, ...)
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
  collection: 'homepage_impact',
});

module.exports = mongoose.model('HomepageImpact', impactSectionSchema);
