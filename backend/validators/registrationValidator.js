const { body, param } = require('express-validator');
const { REGISTRATION_STATUSES } = require('../models/Registration');

const registrationIdParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid registration ID.'),
];

const registrationStatusValidator = [
  ...registrationIdParamValidator,
  body('status')
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(REGISTRATION_STATUSES)
    .withMessage(`Status must be one of: ${REGISTRATION_STATUSES.join(', ')}.`),
];

module.exports = {
  registrationIdParamValidator,
  registrationStatusValidator,
};
