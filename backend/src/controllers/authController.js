const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (user) => jwt.sign(
  {
    sub: user.id,
    role: user.role,
  },
  env.jwtSecret,
  { expiresIn: env.jwtExpiresIn }
);

const sendAuth = (res, user, statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    token: signToken(user),
    user,
  });
};

exports.register = asyncHandler(async (req, res) => {
  const existingCount = await User.countDocuments();
  const requestedRole = req.body.role || 'editor';
  const role = existingCount === 0 ? 'admin' : requestedRole;

  if (existingCount > 0 && (!req.user || req.user.role !== 'admin')) {
    throw new ApiError(403, 'Only admins can create additional users');
  }

  const passwordHash = await User.hashPassword(req.body.password);
  const user = await User.create({
    name: req.body.name,
    email: req.body.email,
    passwordHash,
    role,
  });

  sendAuth(res, user, 201);
});

exports.login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+passwordHash');

  if (!user || !user.isActive || !(await user.comparePassword(req.body.password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  user.lastLoginAt = new Date();
  await user.save();

  sendAuth(res, user);
});

exports.me = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});
