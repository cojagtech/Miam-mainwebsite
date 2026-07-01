const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema({
  inquiryType: {
    type: String,
    enum: ['general', 'partnership', 'csr', 'volunteer', 'donation', 'program', 'newsletter'],
    default: 'general',
  },
  name: {
    type: String,
    trim: true,
    maxlength: 180,
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    maxlength: 255,
  },
  phone: {
    type: String,
    trim: true,
    maxlength: 80,
  },
  organization: {
    type: String,
    trim: true,
    maxlength: 220,
  },
  subject: {
    type: String,
    trim: true,
    maxlength: 255,
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 5000,
  },
  sourceUrl: String,
  status: {
    type: String,
    enum: ['new', 'in-review', 'responded', 'closed', 'spam'],
    default: 'new',
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

contactMessageSchema.index({ status: 1, createdAt: -1 });
contactMessageSchema.index({ inquiryType: 1, createdAt: -1 });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
