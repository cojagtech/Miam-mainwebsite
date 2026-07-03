const mongoose = require('mongoose');

const teamMemberSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 180,
  },
  roleTitle: {
    type: String,
    trim: true,
    maxlength: 220,
  },
  group: {
    type: String,
    enum: ['board', 'founder', 'core-team', 'field-team', 'advisory-team', 'volunteer', 'other'],
    default: 'other',
  },
  bio: String,
  photoUrl: String,
  email: String,
  linkedinUrl: String,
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
}, {
  timestamps: true,
});

teamMemberSchema.index({ group: 1, status: 1, order: 1 });

module.exports = mongoose.model('TeamMember', teamMemberSchema);
