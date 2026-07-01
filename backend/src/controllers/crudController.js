const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

const getPagination = (query) => {
  const page = Math.max(Number(query.page || 1), 1);
  const limit = Math.min(Math.max(Number(query.limit || 20), 1), 100);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const pickFilters = (query, allowedFilters) => {
  return allowedFilters.reduce((filters, key) => {
    if (query[key] !== undefined && query[key] !== '') filters[key] = query[key];
    return filters;
  }, {});
};

const createCrudController = (Model, options = {}) => {
  const allowedFilters = options.allowedFilters || ['status', 'category', 'group', 'isFeatured'];
  const defaultSort = options.defaultSort || 'order -createdAt';
  const populate = options.populate || null;

  const applyPopulate = (query) => (populate ? query.populate(populate) : query);

  return {
    list: asyncHandler(async (req, res) => {
      const { page, limit, skip } = getPagination(req.query);
      const filters = pickFilters(req.query, allowedFilters);
      const sort = req.query.sort || defaultSort;

      const [items, total] = await Promise.all([
        applyPopulate(Model.find(filters).sort(sort).skip(skip).limit(limit)),
        Model.countDocuments(filters),
      ]);

      res.json({
        success: true,
        data: items,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    }),

    get: asyncHandler(async (req, res) => {
      const query = Model.findById(req.params.id);
      const item = await applyPopulate(query);
      if (!item) throw new ApiError(404, 'Record not found');

      res.json({
        success: true,
        data: item,
      });
    }),

    create: asyncHandler(async (req, res) => {
      const item = await Model.create({
        ...req.body,
        updatedBy: req.user ? req.user.id : undefined,
      });

      res.status(201).json({
        success: true,
        data: item,
      });
    }),

    update: asyncHandler(async (req, res) => {
      const item = await Model.findByIdAndUpdate(
        req.params.id,
        {
          ...req.body,
          updatedBy: req.user ? req.user.id : undefined,
        },
        { new: true, runValidators: true }
      );

      if (!item) throw new ApiError(404, 'Record not found');

      res.json({
        success: true,
        data: item,
      });
    }),

    remove: asyncHandler(async (req, res) => {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) throw new ApiError(404, 'Record not found');

      res.status(204).send();
    }),
  };
};

module.exports = createCrudController;
