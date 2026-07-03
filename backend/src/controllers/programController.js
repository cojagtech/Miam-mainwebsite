const Program = require('../models/Program');
const createCrudController = require('./crudController');

module.exports = createCrudController(Program, {
  allowedFilters: ['status', 'category', 'isFeatured'],
  defaultSort: 'order name',
  populate: 'gallery',
});
