const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const auth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [, token] = header.split(' ');

  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const user = await User.findById(decoded.id).select('+passwordChangedAt');
  if (!user) {
    throw new ApiError(401, 'User no longer exists');
  }

  if (user.passwordChangedAfterToken(decoded.iat, decoded.iatMs)) {
    throw new ApiError(401, 'Password was recently changed. Please sign in again.');
  }

  req.user = user;
  next();
});

module.exports = { auth };
