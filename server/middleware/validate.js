const { validationResult } = require('express-validator');

function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((item) => ({
    field: item.path,
    message: item.msg,
  }));

  return res.status(422).json({
    success: false,
    message: 'Validation failed',
    errors,
  });
}

module.exports = { validate };
