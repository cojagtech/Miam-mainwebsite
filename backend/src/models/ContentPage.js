const mongoose = require('mongoose');

// NOTE: Homepage no longer uses this model — its 7 sections each live in
// their own dedicated collection under src/models/homepage/. ContentPage
// is now used for generic single-page content like "About".

const linkSchema = new mongoose.Schema({
  label: String,
  url: String,
}, { _id: false });

const mediaRefSchema = new mongoose.Schema({
  url: String,
  alt: String,
  caption: String,
  mediaId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MediaAsset',
  },
}, { _id: false });

const sectionBlockSchema = new mongoose.Schema({
  key: String,
  title: String,
  subtitle: String,
  body: String,
  icon: String,
  image: mediaRefSchema,
  link: linkSchema,
  order: {
    type: Number,
    default: 0,
  },
  isVisible: {
    type: Boolean,
    default: true,
  },
}, { _id: false });

const sectionSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['hero', 'rich_text', 'cards', 'impact', 'gallery', 'stories', 'team', 'partners', 'awards', 'cta', 'custom'],
    default: 'custom',
  },
  eyebrow: String,
  heading: String,
  body: String,
  blocks: [sectionBlockSchema],
  settings: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  order: {
    type: Number,
    default: 0,
  },
  isVisible: {
    type: Boolean,
    default: true,
  },
}, { _id: false });

const contentPageSchema = new mongoose.Schema({
  pageType: {
    type: String,
    enum: ['home', 'about', 'program', 'initiative', 'contact', 'landing'],
    required: true,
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
    required: true,
    trim: true,
    maxlength: 255,
  },
  metaDescription: String,
  hero: {
    title: String,
    subtitle: String,
    body: String,
    media: mediaRefSchema,
    primaryCta: linkSchema,
    secondaryCta: linkSchema,
  },
  sections: [sectionSchema],
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft',
  },
  publishedAt: Date,
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, {
  timestamps: true,
});

contentPageSchema.index({ pageType: 1, status: 1 });

module.exports = mongoose.model('ContentPage', contentPageSchema);
