const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((e) => ({
      field: e.path || e.param,
      message: e.msg,
    }));
    const firstMsg = errors[0]?.message || 'Validation failed';
    return next(new ApiError(422, firstMsg, errors));
  }
  next();
};

module.exports = validate;
