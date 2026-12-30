const express = require('express');
const {
  getOfficerOverview,
  getStudentOverview,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get(
  '/overview',
  protect,
  authorizeRoles('placement_officer'),
  getOfficerOverview
);

router.get(
  '/student',
  protect,
  authorizeRoles('student'),
  getStudentOverview
);

module.exports = router;
