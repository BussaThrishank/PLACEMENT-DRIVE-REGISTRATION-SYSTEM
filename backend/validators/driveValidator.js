const { body, param, query } = require('express-validator');

const driveIdParamValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid placement drive ID.'),
];

const createDriveValidator = [
  body('companyName')
    .trim()
    .notEmpty()
    .withMessage('Company name is required.')
    .isLength({ min: 2, max: 120 })
    .withMessage('Company name must be between 2 and 120 characters.'),

  body('jobRole')
    .trim()
    .notEmpty()
    .withMessage('Job role is required.')
    .isLength({ min: 2, max: 120 })
    .withMessage('Job role must be between 2 and 120 characters.'),

  body('minimumCGPA')
    .notEmpty()
    .withMessage('Minimum CGPA is required.')
    .isFloat({ min: 0, max: 10 })
    .withMessage('Minimum CGPA must be a number between 0 and 10.')
    .toFloat(),

  body('registrationDeadline')
    .notEmpty()
    .withMessage('Registration deadline is required.')
    .isISO8601()
    .withMessage('Registration deadline must be a valid date.')
    .toDate(),

  body('driveDate')
    .notEmpty()
    .withMessage('Drive date is required.')
    .isISO8601()
    .withMessage('Drive date must be a valid date.')
    .toDate()
    .custom((value, { req }) => {
      if (req.body.registrationDeadline) {
        const deadline = new Date(req.body.registrationDeadline);
        if (value.getTime() < deadline.getTime()) {
          throw new Error('Drive date must be on or after the registration deadline.');
        }
      }
      return true;
    }),

  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required.')
    .isLength({ min: 2, max: 120 })
    .withMessage('Location must be between 2 and 120 characters.'),

  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required.')
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters.'),

  body('status')
    .optional()
    .isIn(['open', 'closed'])
    .withMessage('Status must be either open or closed.'),
];

const updateDriveValidator = [
  ...driveIdParamValidator,

  body('companyName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Company name must be between 2 and 120 characters.'),

  body('jobRole')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Job role must be between 2 and 120 characters.'),

  body('minimumCGPA')
    .optional()
    .isFloat({ min: 0, max: 10 })
    .withMessage('Minimum CGPA must be a number between 0 and 10.')
    .toFloat(),

  body('registrationDeadline')
    .optional()
    .isISO8601()
    .withMessage('Registration deadline must be a valid date.')
    .toDate(),

  body('driveDate')
    .optional()
    .isISO8601()
    .withMessage('Drive date must be a valid date.')
    .toDate(),

  body('location')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Location must be between 2 and 120 characters.'),

  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters.'),

  body('status')
    .optional()
    .isIn(['open', 'closed'])
    .withMessage('Status must be either open or closed.'),
];

const updateDriveStatusValidator = [
  ...driveIdParamValidator,

  body('status')
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(['open', 'closed'])
    .withMessage('Status must be either open or closed.'),

  body('registrationDeadline')
    .optional()
    .isISO8601()
    .withMessage('Registration deadline must be a valid date.')
    .toDate(),

  body('driveDate')
    .optional()
    .isISO8601()
    .withMessage('Drive date must be a valid date.')
    .toDate(),
];

const listDrivesQueryValidator = [
  query('minCgpa')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0, max: 10 })
    .withMessage('minCgpa must be between 0 and 10.'),
  query('maxCgpa')
    .optional({ checkFalsy: true })
    .isFloat({ min: 0, max: 10 })
    .withMessage('maxCgpa must be between 0 and 10.'),
  query('status')
    .optional({ checkFalsy: true })
    .isIn(['all', 'open', 'closed'])
    .withMessage('Status must be all, open, or closed.'),
  query('page')
    .optional({ checkFalsy: true })
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional({ checkFalsy: true })
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
];

module.exports = {
  driveIdParamValidator,
  createDriveValidator,
  updateDriveValidator,
  updateDriveStatusValidator,
  listDrivesQueryValidator,
};
