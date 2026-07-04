const mongoose = require('mongoose');

// Reused by every homepage section collection so all 7 clusters share the
// exact same shape for links, media, badges, and blocks.

const linkSchema = new mongoose.Schema({
  label: String,
  url: String,
  icon: String, // material icon name shown next to the CTA, e.g. "favorite"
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

const badgeSchema = new mongoose.Schema({
  icon: String,  // material icon name, e.g. "shield"
  label: String, // e.g. "80G Tax Exempt"
}, { _id: false });

// One reusable card/slide/stat shape used inside a section's `blocks` array.
//  - Guiding Values card : hindi, title, subtitle (english label), body, icon
//  - Key Program card    : title, icon (badge), image, body, link (Explore More)
//  - Impact stat         : title (label text), icon, value (count), suffix
//  - Story slide         : image.url (YouTube embed URL), link.url (watch URL), body (caption)
//  - CTA trust chip      : title (label text), icon
const blockSchema = new mongoose.Schema({
  title: String,
  subtitle: String,
  hindi: String,   // Devanagari word, used by the Guiding Values cards
  body: String,
  icon: String,
  value: Number,   // numeric count, used by Impact stat cards
  suffix: String,  // e.g. "+", used by Impact stat cards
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

module.exports = { linkSchema, mediaRefSchema, badgeSchema, blockSchema };
