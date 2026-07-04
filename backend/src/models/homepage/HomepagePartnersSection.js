const mongoose = require('mongoose');
const { linkSchema } = require('./homepageShared');

// homepage_partners — one singleton document holding only the section
// heading and the CSR CTA. Partner LOGOS are managed separately in the
// existing `Partner` collection (Collections → Partners in the admin panel)
// and are not duplicated here.
const partnersSectionSchema = new mongoose.Schema({
  heading: String,   // e.g. "Our Partners in Impact"
  link: linkSchema,  // "Explore CSR Partnerships"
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
  collection: 'homepage_partners',
});

module.exports = mongoose.model('HomepagePartnersSection', partnersSectionSchema);
