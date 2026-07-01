const GalleryItem = require('../models/GalleryItem');
const createCrudController = require('./crudController');

module.exports = createCrudController(GalleryItem, {
  allowedFilters: ['status', 'category', 'program', 'isFeatured'],
  defaultSort: 'order -createdAt',
  populate: 'program',
});
