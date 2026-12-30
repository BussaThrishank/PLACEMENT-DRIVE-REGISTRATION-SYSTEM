const { validationResult } = require('express-validator');
const { sendError } = require('../utils/apiResponse');

const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formattedErrors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param || 'unknown',
    message: err.msg,
  }));

  return sendError(
    res,
    400,
    formattedErrors[0]?.message || 'Validation failed. Please check your inputs.',
    formattedErrors
  );
};

module.exports = validateRequest;
