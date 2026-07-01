const path = require('path');
const MediaAsset = require('../models/MediaAsset');
const asyncHandler = require('../utils/asyncHandler');

const getAssetType = (mimeType) => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType === 'application/pdf') return 'document';
  return 'document';
};

exports.uploadSingle = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded',
    });
  }

  const publicUrl = `/uploads/${path.basename(req.file.path)}`;
  const asset = await MediaAsset.create({
    title: req.body.title || req.file.originalname,
    altText: req.body.altText,
    caption: req.body.caption,
    assetType: getAssetType(req.file.mimetype),
    filePath: req.file.path,
    publicUrl,
    mimeType: req.file.mimetype,
    fileSizeBytes: req.file.size,
    uploadedBy: req.user.id,
  });

  res.status(201).json({
    success: true,
    data: asset,
  });
});
