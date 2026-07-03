const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 255,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  summary: String,
  description: String,
  eventDate: {
    type: Date,
    required: true,
  },
  endDate: Date,
  location: String,
  coverImage: {
    url: String,
    alt: String,
  },
  category: {
    type: String,
    enum: ['plantation', 'training', 'awareness', 'award', 'community', 'education', 'other'],
    default: 'other',
  },
  program: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Program',
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'published',
  },
  isFeatured: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

eventSchema.index({ eventDate: -1, status: 1 });

module.exports = mongoose.model('Event', eventSchema);
