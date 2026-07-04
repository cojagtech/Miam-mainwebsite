const mongoose = require('mongoose');
const { blockSchema } = require('./homepageShared');

// homepage_programs — one singleton document holding the section intro and
// the five "Key Programs" cards.
const programsSectionSchema = new mongoose.Schema({
  eyebrow: String,
  heading: String,
  body: String,
  blocks: [blockSchema], // the 5 program cards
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
  collection: 'homepage_programs',
});

module.exports = mongoose.model('HomepagePrograms', programsSectionSchema);
