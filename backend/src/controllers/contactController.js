const ContactMessage = require('../models/ContactMessage');
const asyncHandler = require('../utils/asyncHandler');
const createCrudController = require('./crudController');

const adminCrud = createCrudController(ContactMessage, {
  allowedFilters: ['status', 'inquiryType'],
  defaultSort: '-createdAt',
  populate: 'assignedTo',
});

exports.create = asyncHandler(async (req, res) => {
  const message = await ContactMessage.create({
    ...req.body,
    sourceUrl: req.body.sourceUrl || req.get('referer'),
  });

  res.status(201).json({
    success: true,
    message: 'Thank you. Your message has been received.',
    data: {
      id: message.id,
      status: message.status,
    },
  });
});

exports.list = adminCrud.list;
exports.get = adminCrud.get;
exports.update = adminCrud.update;
exports.remove = adminCrud.remove;
