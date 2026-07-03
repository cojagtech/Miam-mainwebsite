const Partner = require('../models/Partner');
const createCrudController = require('./crudController');

module.exports = createCrudController(Partner, {
  allowedFilters: ['status', 'category', 'isFeatured'],
  defaultSort: 'order name',
});
