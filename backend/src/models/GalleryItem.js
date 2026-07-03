const mongoose = require('mongoose');

const galleryItemSchema = new mongoose.Schema({
  title: {
    type: String,
    trim: true,
    maxlength: 220,
  },
  imageUrl: {
    type: String,
    required: true,
    trim: true,
  },
  altText: {
    type: String,
    trim: true,
    maxlength: 255,
  },
  caption: String,
  category: {
    type: String,
    enum: ['homepage', 'environment', 'women-empowerment', 'education-youth', 'community', 'events', 'team', 'other'],
    default: 'other',
  },
  program: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Program',
  },
  isFeatured: {
    type: Boolean,
    default: false,
  },
  isWide: {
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
}, {
  timestamps: true,
});

galleryItemSchema.index({ category: 1, status: 1, order: 1 });

module.exports = mongoose.model('GalleryItem', galleryItemSchema);
