const mongoose = require('mongoose');
const { blockSchema, linkSchema } = require('./homepageShared');

// homepage_stories — one singleton document holding the section intro,
// video story slides, and the "View All Stories on YouTube" CTA.
const storiesSectionSchema = new mongoose.Schema({
  eyebrow: String,
  heading: String,
  body: String,
  blocks: [blockSchema], // the video story slides
  link: linkSchema,      // "View All Stories on YouTube"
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
  collection: 'homepage_stories',
});

module.exports = mongoose.model('HomepageStories', storiesSectionSchema);
