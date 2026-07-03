const Testimonial = require('../models/Testimonial');
const createCrudController = require('./crudController');

module.exports = createCrudController(Testimonial, {
  allowedFilters: ['status', 'category', 'program', 'isFeatured'],
  defaultSort: 'order -createdAt',
  populate: 'program',
});
