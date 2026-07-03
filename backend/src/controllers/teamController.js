const TeamMember = require('../models/TeamMember');
const createCrudController = require('./crudController');

module.exports = createCrudController(TeamMember, {
  allowedFilters: ['status', 'group', 'isFeatured'],
  defaultSort: 'order name',
});
