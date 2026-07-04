const mongoose = require('mongoose');
const { blockSchema } = require('./homepageShared');

// homepage_values — one singleton document holding the section intro and
// the three "Guiding Values" cards.
const valuesSectionSchema = new mongoose.Schema({
  eyebrow: String,
  heading: String,
  body: String,
  blocks: [blockSchema], // the value cards (Manvata / Sanskruti / Sanskar)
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
  collection: 'homepage_values',
});

module.exports = mongoose.model('HomepageValues', valuesSectionSchema);
