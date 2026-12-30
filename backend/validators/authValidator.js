const { body } = require('express-validator');

const PASSWORD_STRENGTH_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters.'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .matches(PASSWORD_STRENGTH_REGEX)
    .withMessage(
      'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
    ),

  body('confirmPassword')
    .optional({ nullable: true })
    .custom((value, { req }) => {
      if (value !== undefined && value !== null && value !== req.body.password) {
        throw new Error('Passwords do not match.');
      }
      return true;
    }),

  body('cgpa')
    .notEmpty()
    .withMessage('CGPA is required.')
    .isFloat({ min: 0, max: 10 })
    .withMessage('CGPA must be a number between 0 and 10.')
    .toFloat(),
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password')
    .notEmpty()
    .withMessage('Password is required.'),
];

const createOfficerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters.'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password')
    .notEmpty()
    .withMessage('Password is required.')
    .matches(PASSWORD_STRENGTH_REGEX)
    .withMessage(
      'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
    ),
];

module.exports = {
  registerValidator,
  loginValidator,
  createOfficerValidator,
};
