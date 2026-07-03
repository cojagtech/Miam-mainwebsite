const mongoose = require('mongoose');

const testimonialSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 180,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  title: {
    type: String,
    trim: true,
    maxlength: 220,
  },
  roleLabel: {
    type: String,
    trim: true,
    maxlength: 220,
  },
  quote: {
    type: String,
    required: true,
    trim: true,
    maxlength: 4000,
  },
  imageUrl: String,
  videoUrl: String,
  program: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Program',
  },
  category: {
    type: String,
    enum: ['homepage', 'women-empowerment', 'education-youth', 'environment', 'community', 'other'],
    default: 'other',
  },
  isFeatured: {
    type: Boolean,
    default: false,
  },
  order: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'published',
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

testimonialSchema.index({ category: 1, status: 1, order: 1 });

module.exports = mongoose.model('Testimonial', testimonialSchema);
