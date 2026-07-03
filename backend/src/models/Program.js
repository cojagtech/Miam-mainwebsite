const mongoose = require('mongoose');

const metricSchema = new mongoose.Schema({
  label: {
    type: String,
    required: true,
  },
  value: {
    type: String,
    required: true,
  },
  numericValue: Number,
  icon: String,
  description: String,
  order: {
    type: Number,
    default: 0,
  },
}, { _id: false });

const programSchema = new mongoose.Schema({
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 220,
  },
  category: {
    type: String,
    enum: ['environment', 'women-empowerment', 'education-youth', 'community', 'human-animal-coexistence', 'other'],
    required: true,
  },
  tagline: String,
  summary: String,
  description: String,
  icon: String,
  coverImage: {
    url: String,
    alt: String,
  },
  metrics: [metricSchema],
  gallery: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GalleryItem',
  }],
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'published',
  },
  order: {
    type: Number,
    default: 0,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

programSchema.index({ category: 1, status: 1, order: 1 });

module.exports = mongoose.model('Program', programSchema);
