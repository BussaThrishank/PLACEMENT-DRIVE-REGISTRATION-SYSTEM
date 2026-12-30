const express = require('express');
const {
  registerStudent,
  login,
  getCurrentUser,
  provisionPlacementOfficer,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { createRateLimiter } = require('../middleware/rateLimiter');
const {
  registerValidator,
  loginValidator,
  createOfficerValidator,
} = require('../validators/authValidator');

const router = express.Router();

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please try again after 15 minutes.',
});

router.post('/register', authRateLimiter, registerValidator, validateRequest, registerStudent);
router.post('/login', authRateLimiter, loginValidator, validateRequest, login);
router.get('/me', protect, getCurrentUser);
router.post(
  '/officers',
  protect,
  authorizeRoles('placement_officer'),
  createOfficerValidator,
  validateRequest,
  provisionPlacementOfficer
);

module.exports = router;
