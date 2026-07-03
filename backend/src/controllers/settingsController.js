const Setting = require('../models/Setting');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

exports.listPublic = asyncHandler(async (req, res) => {
  const settings = await Setting.find({ isPublic: true }).sort('key');
  const data = settings.reduce((acc, setting) => {
    acc[setting.key] = setting.value;
    return acc;
  }, {});

  res.json({
    success: true,
    data,
  });
});

exports.list = asyncHandler(async (req, res) => {
  const settings = await Setting.find().sort('key');
  res.json({
    success: true,
    data: settings,
  });
});

exports.upsert = asyncHandler(async (req, res) => {
  const setting = await Setting.findOneAndUpdate(
    { key: req.params.key },
    {
      key: req.params.key,
      value: req.body.value,
      description: req.body.description,
      isPublic: req.body.isPublic,
      updatedBy: req.user.id,
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.json({
    success: true,
    data: setting,
  });
});

exports.remove = asyncHandler(async (req, res) => {
  const setting = await Setting.findOneAndDelete({ key: req.params.key });
  if (!setting) throw new ApiError(404, 'Setting not found');
  res.status(204).send();
});
