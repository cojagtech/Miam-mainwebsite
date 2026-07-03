const Event = require('../models/Event');
const createCrudController = require('./crudController');

module.exports = createCrudController(Event, {
  allowedFilters: ['status', 'category', 'program', 'isFeatured'],
  defaultSort: '-eventDate',
  populate: 'program',
});
