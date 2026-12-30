const express = require('express');
const {
  getMyRegistrations,
  updateRegistrationStatus,
} = require('../controllers/registrationController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { registrationStatusValidator } = require('../validators/registrationValidator');

const router = express.Router();

router.get('/my', protect, authorizeRoles('student'), getMyRegistrations);
router.patch(
  '/:id/status',
  protect,
  authorizeRoles('placement_officer'),
  registrationStatusValidator,
  validateRequest,
  updateRegistrationStatus
);

module.exports = router;
