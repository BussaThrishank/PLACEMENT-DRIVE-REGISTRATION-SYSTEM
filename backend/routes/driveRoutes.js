const express = require('express');
const {
  createDrive,
  getAllDrives,
  getDriveById,
  updateDrive,
  updateDriveStatus,
  deleteDrive,
} = require('../controllers/driveController');
const {
  registerForDrive,
  getDriveRegistrations,
  exportDriveRegistrationsCsv,
} = require('../controllers/registrationController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { parseResumeUpload } = require('../middleware/resumeUploadMiddleware');
const {
  driveIdParamValidator,
  createDriveValidator,
  updateDriveValidator,
  updateDriveStatusValidator,
  listDrivesQueryValidator,
} = require('../validators/driveValidator');

const router = express.Router();

router
  .route('/')
  .get(optionalAuth, listDrivesQueryValidator, validateRequest, getAllDrives)
  .post(
    protect,
    authorizeRoles('placement_officer'),
    createDriveValidator,
    validateRequest,
    createDrive
  );

router
  .route('/:id')
  .get(optionalAuth, driveIdParamValidator, validateRequest, getDriveById)
  .put(
    protect,
    authorizeRoles('placement_officer'),
    updateDriveValidator,
    validateRequest,
    updateDrive
  )
  .delete(
    protect,
    authorizeRoles('placement_officer'),
    driveIdParamValidator,
    validateRequest,
    deleteDrive
  );

router.patch(
  '/:id/status',
  protect,
  authorizeRoles('placement_officer'),
  updateDriveStatusValidator,
  validateRequest,
  updateDriveStatus
);

router.post(
  '/:id/register',
  protect,
  authorizeRoles('student'),
  driveIdParamValidator,
  validateRequest,
  parseResumeUpload,
  registerForDrive
);

router.get(
  '/:id/registrations',
  protect,
  authorizeRoles('placement_officer'),
  driveIdParamValidator,
  validateRequest,
  getDriveRegistrations
);

router.get(
  '/:id/registrations/export',
  protect,
  authorizeRoles('placement_officer'),
  driveIdParamValidator,
  validateRequest,
  exportDriveRegistrationsCsv
);

module.exports = router;
