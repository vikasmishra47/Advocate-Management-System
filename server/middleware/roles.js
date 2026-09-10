const ApiError = require('../utils/ApiError');
const { STAFF_ROLES } = require('../utils/constants');

function requireStaff(req, res, next) {
  if (!req.user || !STAFF_ROLES.includes(req.user.role)) {
    return next(new ApiError(403, 'Staff access required'));
  }
  next();
}

function requireClient(req, res, next) {
  if (!req.user || req.user.role !== 'client') {
    return next(new ApiError(403, 'Client portal access required'));
  }
  if (!req.user.linkedClient) {
    return next(new ApiError(403, 'This portal account is not linked to a client record'));
  }
  next();
}

function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission for this action'));
    }
    next();
  };
}

module.exports = { requireStaff, requireClient, requireRoles };
