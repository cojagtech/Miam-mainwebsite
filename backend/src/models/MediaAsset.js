const mongoose = require('mongoose');

const mediaAssetSchema = new mongoose.Schema({
  title: {
    type: String,
    trim: true,
    maxlength: 220,
  },
  altText: {
    type: String,
    trim: true,
    maxlength: 255,
  },
  caption: {
    type: String,
    trim: true,
  },
  assetType: {
    type: String,
    enum: ['image', 'video', 'document', 'logo'],
    required: true,
  },
  filePath: {
    type: String,
    required: true,
  },
  publicUrl: {
    type: String,
    required: true,
  },
  mimeType: String,
  fileSizeBytes: Number,
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  isPublic: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

mediaAssetSchema.index({ assetType: 1, createdAt: -1 });

module.exports = mongoose.model('MediaAsset', mediaAssetSchema);
