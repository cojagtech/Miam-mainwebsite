const mongoose = require('mongoose');

const partnerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 220,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  category: {
    type: String,
    enum: ['csr', 'ngo', 'government', 'knowledge', 'corporate', 'other'],
    default: 'other',
  },
  description: String,
  logoUrl: String,
  websiteUrl: String,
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

partnerSchema.index({ category: 1, status: 1, order: 1 });

module.exports = mongoose.model('Partner', partnerSchema);
